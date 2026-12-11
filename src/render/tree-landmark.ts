import * as THREE from 'three';
import { CHUNK } from '../world/world';
import { scenicTileSample } from './scenic-tile';
import {
  TREE_LANDMARK_FAR, TREE_LANDMARK_NATIVE, treeLandmarkBounds, treeLandmarkStory, treeLodStep,
  type TreeLandmarkMesh, type TreeLandmarkSource, type TreeLandmarkStep,
} from '../world/tree-landmark';

export interface TreeNativeDetail {
  // Revision changes on each accepted chunk reply, including successful meshes that turn out to be empty.
  revision: number;
  // Same drawn rows as the chunk renderer; both bounds are in block coordinates.
  minY: number; maxY: number;
  grown: number;
  ready: (x: number, y: number, z: number) => boolean;
}

/** A two-drawable landmark at most, with just one LOD visible. The native voxel renderer wins at each ready chunk;
 *  the approximate shell stays behind the rest of the tree, rather than vanishing a story at a time as you fly. */
export class TreeLandmark {
  private worker: Worker | null;
  private readonly models = new Map<TreeLandmarkStep, THREE.Mesh>();
  private readonly bounds;
  private readonly colsX: number;
  private readonly colsZ: number;
  private readonly mask: THREE.DataTexture;
  private readonly material: THREE.MeshBasicMaterial;
  private maskKey = '';
  private step: TreeLandmarkStep = 4;
  private shown: TreeLandmarkStep | null = null;

  constructor(private readonly parent: THREE.Object3D, atlas: THREE.Texture, private readonly source: TreeLandmarkSource) {
    const b = this.bounds = treeLandmarkBounds(source);
    this.colsX = (b.x1 - b.x0) / CHUNK;
    this.colsZ = (b.z1 - b.z0) / CHUNK;
    this.mask = new THREE.DataTexture(new Uint8Array(this.colsX * this.colsZ * (b.y1 - b.y0)),
      this.colsX * this.colsZ, b.y1 - b.y0, THREE.RedFormat, THREE.UnsignedByteType);
    this.mask.needsUpdate = true;
    this.material = new THREE.MeshBasicMaterial({ map: atlas, vertexColors: true });
    // The terrain keeps its own fog range. Only the landmark's material reads the long atmospheric gradient.
    this.material.onBeforeCompile = shader => {
      shader.uniforms.treeNative = { value: this.mask };
      shader.uniforms.treeMaskOrigin = { value: new THREE.Vector3(b.x0, b.y0, b.z0) };
      shader.uniforms.treeMaskSize = { value: new THREE.Vector3(this.colsX, this.colsX * this.colsZ, b.y1 - b.y0) };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 landmarkSample; varying vec3 vLandmarkSample;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLandmarkSample = landmarkSample;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vLandmarkSample; uniform sampler2D treeNative; uniform vec3 treeMaskOrigin, treeMaskSize;')
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          vec3 local = vLandmarkSample - treeMaskOrigin;
          vec2 column = floor(local.xz / ${CHUNK}.0);
          float u = (column.x + column.y * treeMaskSize.x + 0.5) / treeMaskSize.y;
          float v = (floor(local.y) + 0.5) / treeMaskSize.z;
          if (texture2D(treeNative, vec2(u, v)).r > 0.5) discard;`)
        .replace('#include <map_fragment>', scenicTileSample)
        .replace('#include <fog_fragment>', `#ifdef USE_FOG
          float mist = 0.60 * smoothstep(128.0, 1520.0, vFogDepth);
          mist = mix(mist, 1.0, smoothstep(1660.0, ${TREE_LANDMARK_FAR}.0, vFogDepth));
          gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, mist);
        #endif`);
    };
    this.worker = new Worker(new URL('../world/tree-landmark.worker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = ({ data }: MessageEvent<TreeLandmarkMesh>) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(data.uvs, 2));
      g.setAttribute('color', new THREE.BufferAttribute(data.colors, 3));
      g.setAttribute('landmarkSample', new THREE.BufferAttribute(data.sample, 3));
      g.setIndex(new THREE.BufferAttribute(data.indices, 1));
      const mesh = new THREE.Mesh(g, this.material);
      mesh.name = `giant-tree-lod-${data.step}`;
      mesh.visible = false;
      this.models.set(data.step, mesh);
      this.parent.add(mesh);
      if (this.models.size === 2) { this.worker?.terminate(); this.worker = null; }
    };
    this.worker.postMessage(source);
  }

  get ready() { return this.models.size > 0; }

  show(distance: number, detail: TreeNativeDetail) {
    this.step = treeLodStep(distance, this.step);
    const step = this.models.has(this.step) ? this.step : this.models.has(4) ? 4 : null;
    if (this.shown !== step) {
      this.hide();
      if (step) this.models.get(step)!.visible = true;
      this.shown = step;
    }
    if (!step) return;
    const native = distance <= TREE_LANDMARK_NATIVE;
    const minRow = Math.floor(detail.minY / CHUNK), maxRow = Math.ceil(detail.maxY / CHUNK) - 1;
    const key = native ? `${detail.revision}:${minRow}:${maxRow}:${detail.grown}` : 'far';
    if (key === this.maskKey) return;
    this.maskKey = key;
    const pixels = this.mask.image.data as Uint8Array;
    const b = this.bounds, width = this.colsX * this.colsZ;
    const cx0 = b.x0 / CHUNK, cz0 = b.z0 / CHUNK;
    pixels.fill(0);
    if (native) {
      const row = new Uint8Array(width);
      for (let cy = Math.max(minRow, b.y0 / CHUNK); cy <= Math.min(maxRow, b.y1 / CHUNK - 1); cy++) {
        for (let z = 0; z < this.colsZ; z++) for (let x = 0; x < this.colsX; x++)
          row[x + z * this.colsX] = detail.ready(cx0 + x, cy, cz0 + z) ? 255 : 0;
        for (let y = cy * CHUNK; y < (cy + 1) * CHUNK; y++) {
          const story = treeLandmarkStory(y, this.source.surfaceY);
          if (story >= 0 && (detail.grown & (1 << story))) pixels.set(row, (y - b.y0) * width);
        }
      }
    }
    this.mask.needsUpdate = true;
  }

  hide() {
    if (this.shown) this.models.get(this.shown)!.visible = false;
    this.shown = null;
  }

  dispose() {
    this.worker?.terminate();
    for (const m of this.models.values()) { this.parent.remove(m); m.geometry.dispose(); }
    this.models.clear();
    this.mask.dispose();
    this.material.dispose();
  }
}

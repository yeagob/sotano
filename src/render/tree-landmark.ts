import * as THREE from 'three';
import { CHUNK } from '../world/world';
import { MATERIALS } from '../content/materials';
import { pal } from '../content/palette';
import { LANDSCAPE_MATERIAL, LANDSCAPE_RADIUS, type ExteriorLandscapeMesh } from '../world/exterior-landscape';
import type { TreeLandmarkReply } from '../world/tree-landmark.worker';
import { scenicGroundFog, scenicRootContact, scenicTileSample, type ScenicRootContact } from './scenic-tile';
import {
  TREE_CONTACT_SIZE, TREE_LANDMARK_FAR, TREE_LANDMARK_NATIVE, treeLandmarkBounds, treeLandmarkStory, treeLodStep,
  type TreeLandmarkSource, type TreeLandmarkStep,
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
  private readonly terrainMaterial: THREE.MeshBasicMaterial;
  private readonly terrainStrength = { value: 0 };
  private readonly terrainStart = { value: 0 };
  private terrain: THREE.Mesh | null = null;
  private readonly contactWeight = { value: 0 };
  readonly groundContact: ScenicRootContact;
  private readonly depthModel: THREE.Mesh;
  private readonly emptyGeometry = new THREE.BufferGeometry();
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
    const map = new THREE.DataTexture(new Uint8Array(TREE_CONTACT_SIZE ** 2), TREE_CONTACT_SIZE, TREE_CONTACT_SIZE,
      THREE.RedFormat, THREE.UnsignedByteType);
    map.minFilter = map.magFilter = THREE.LinearFilter;
    map.needsUpdate = true;
    const r = TREE_CONTACT_SIZE >> 1;
    this.groundContact = { map, origin: new THREE.Vector3((source.sx >> 1) - r, source.surfaceY + 1, (source.sz >> 1) - r), strength: 0 };
    const b = this.bounds = treeLandmarkBounds(source);
    this.colsX = (b.x1 - b.x0) / CHUNK;
    this.colsZ = (b.z1 - b.z0) / CHUNK;
    this.mask = new THREE.DataTexture(new Uint8Array(this.colsX * this.colsZ * (b.y1 - b.y0)),
      this.colsX * this.colsZ, b.y1 - b.y0, THREE.RedFormat, THREE.UnsignedByteType);
    this.mask.needsUpdate = true;
    this.material = new THREE.MeshBasicMaterial({ map: atlas, vertexColors: true, transparent: true });
    // The tree fades into the actual atmosphere (e.g. moving clouds), not an opaque, monochrome cutout.
    // Once translucent, lay down the front skin in a depth-only pass after the opaque sky and terrain:
    // rear bark or overlapping leaves must not accumulate opacity when seen through the front layer.
    this.depthModel = new THREE.Mesh(this.emptyGeometry,
      new THREE.MeshBasicMaterial({ transparent: true, colorWrite: false, fog: false }));
    this.depthModel.renderOrder = 0.9;
    this.depthModel.visible = false;
    this.parent.add(this.depthModel);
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
          float d = distance(cameraPosition.xz, vLandmarkSample.xz);
          float localFeet = (1.0 - smoothstep(0.0, 15.0, vLandmarkSample.y - ${source.surfaceY}.0))
            * smoothstep(166.0, 208.0, d) * (1.0 - smoothstep(300.0, 430.0, d));
          float haze = 0.38 * smoothstep(205.0, 770.0, d) + 0.045 * localFeet;
          gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, haze);
          float veil = 0.94 * smoothstep(590.0, 1380.0, d);
          float fade = 1.0 - smoothstep(1480.0, ${TREE_LANDMARK_FAR}.0, d);
          float roots = smoothstep(4.0, 46.0, vLandmarkSample.y - ${source.surfaceY}.0);
          gl_FragColor.a *= (1.0 - veil) * fade * mix(1.0, mix(0.52, 1.0, roots), smoothstep(550.0, 1160.0, d));
        #endif`);
    };
    // Also draw slopes facing away from the viewer: the coarse ground is an open topographic shell,
    // not solid voxels, and back-face culling would cut sky holes through mountain passes.
    this.terrainMaterial = new THREE.MeshBasicMaterial({
      vertexColors: true, transparent: true, depthWrite: true, side: THREE.DoubleSide, forceSinglePass: true,
    });
    this.terrainMaterial.onBeforeCompile = shader => {
      shader.uniforms.terrainStrength = this.terrainStrength;
      shader.uniforms.rootContactMap = { value: this.groundContact.map };
      shader.uniforms.rootContactOrigin = { value: this.groundContact.origin };
      shader.uniforms.rootContactStrength = this.contactWeight;
      shader.uniforms.terrainStart = this.terrainStart;
      shader.uniforms.terrainCenter = { value: new THREE.Vector2(source.sx >> 1, source.sz >> 1) };
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTerrainPoint;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTerrainPoint = position;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vTerrainPoint; uniform float terrainStrength, terrainStart; uniform vec2 terrainCenter;' + scenicGroundFog + scenicRootContact)
        .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= rootContactAt(vTerrainPoint);')
        .replace('#include <fog_fragment>', `#ifdef USE_FOG
          float d = distance(cameraPosition.xz, vTerrainPoint.xz);
          vec2 offset = abs(vTerrainPoint.xz - terrainCenter);
          float edge = 1.0 - smoothstep(${LANDSCAPE_RADIUS - 144}.0, ${LANDSCAPE_RADIUS}.0, max(offset.x, offset.y));
          float localRidge = smoothstep(9.0, 34.0, vTerrainPoint.y - ${source.surfaceY}.0);
          float drift = max(scenicMist(d), 0.80 * localRidge);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, drift);
          // Near terraces, use only the distant silhouette so approximated slopes cannot jut through exact cliffs.
          // Flat ground lies just underneath actual voxels and can overlap earlier: a short bare strip here would
          // look like a sky gap beneath the roots, especially from just above the grass at a mountain pass.
          float start = mix(95.0, terrainStart, smoothstep(1.0, 9.0, vTerrainPoint.y - ${source.surfaceY}.0));
          gl_FragColor.a *= smoothstep(start - 22.0, start + 8.0, d) * edge * terrainStrength;
          if (gl_FragColor.a < 0.005) discard;
        #endif`);
    };
    this.worker = new Worker(new URL('../world/tree-landmark.worker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = ({ data: reply }: MessageEvent<TreeLandmarkReply>) => {
      if ('land' in reply) { this.addTerrain(reply.land); return; }
      if ('rootGround' in reply) {
        (this.groundContact.map.image.data as Uint8Array).set(reply.rootGround);
        this.groundContact.map.needsUpdate = true;
        return;
      }
      const data = reply.tree;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(data.uvs, 2));
      g.setAttribute('color', new THREE.BufferAttribute(data.colors, 3));
      g.setAttribute('landmarkSample', new THREE.BufferAttribute(data.sample, 3));
      g.setIndex(new THREE.BufferAttribute(data.indices, 1));
      const mesh = new THREE.Mesh(g, this.material);
      mesh.renderOrder = 1;
      mesh.name = `giant-tree-lod-${data.step}`;
      mesh.visible = false;
      this.models.set(data.step, mesh);
      this.parent.add(mesh);
      if (this.models.size === 2) { this.worker?.terminate(); this.worker = null; }
    };
    this.worker.postMessage(source);
  }

  get ready() { return this.models.size > 0; }

  private addTerrain(data: ExteriorLandscapeMesh) {
    // Mip-distance equivalents of the real outdoor palette; no extra texture or per-face state.
    const shades = new Map<number, THREE.Color>([[LANDSCAPE_MATERIAL.water, new THREE.Color(pal('el.water.surface'))]]);
    for (const [id, material] of MATERIALS.entries()) if (material) shades.set(id, new THREE.Color(pal(material.ramp[2])));
    const fallback = shades.get(LANDSCAPE_MATERIAL.grass)!;
    const c = new Float32Array(data.positions.length);
    for (let i = 0; i < data.materials.length; i++) (shades.get(data.materials[i]!) ?? fallback).toArray(c, i * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    g.setIndex(new THREE.BufferAttribute(data.indices, 1));
    this.terrain = new THREE.Mesh(g, this.terrainMaterial);
    this.terrain.name = 'giant-tree-horizon-relief';
    this.terrain.visible = false;
    this.parent.add(this.terrain);
  }

  updateHorizon(distance: number, nativeRadius: number): number {
    // Inside native range the editable blocks must not leave a baked footprint. At far range the entire forest
    // already sits in the haze. Shade the original bark-to-ground join between those two views.
    this.contactWeight.value = this.groundContact.strength = THREE.MathUtils.smoothstep(distance, TREE_LANDMARK_NATIVE, 216)
      * (1 - THREE.MathUtils.smoothstep(distance, 315, 425));
    if (!this.terrain) return 0;
    // At great range the natural belt of fog should swallow the land, not uncover a broad low-poly floor.
    this.terrainStrength.value = THREE.MathUtils.smoothstep(distance, TREE_LANDMARK_NATIVE, TREE_LANDMARK_NATIVE + 28)
      * (1 - THREE.MathUtils.smoothstep(distance, 760, 1040));
    this.terrainStart.value = nativeRadius;
    this.terrain.visible = this.terrainStrength.value > 0;
    return this.terrainStrength.value;
  }

  show(distance: number, detail: TreeNativeDetail) {
    this.step = treeLodStep(distance, this.step);
    const step = this.models.has(this.step) ? this.step : this.models.has(4) ? 4 : null;
    if (this.shown !== step) {
      this.hide();
      if (step) {
        const mesh = this.models.get(step)!;
        this.depthModel.geometry = mesh.geometry;
        mesh.visible = true;
      }
      this.shown = step;
    }
    this.depthModel.visible = step !== null && distance > 520;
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
    this.depthModel.visible = false;
  }

  dispose() {
    this.worker?.terminate();
    for (const m of this.models.values()) { this.parent.remove(m); m.geometry.dispose(); }
    this.models.clear();
    this.parent.remove(this.depthModel);
    this.emptyGeometry.dispose();
    (this.depthModel.material as THREE.Material).dispose();
    if (this.terrain) { this.parent.remove(this.terrain); this.terrain.geometry.dispose(); }
    this.terrainMaterial.dispose();
    this.groundContact.map.dispose();
    this.mask.dispose();
    this.material.dispose();
  }
}

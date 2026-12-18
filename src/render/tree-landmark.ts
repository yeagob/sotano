import * as THREE from 'three';
import { CHUNK, type VoxelWorld } from '../world/world';
import { MATERIALS } from '../content/materials';
import { ATLAS_COLS, ATLAS_ROWS, TILE_PX } from '../content/tiles';
import { pal } from '../content/palette';
import { LANDSCAPE_MATERIAL, LANDSCAPE_RADIUS, type ExteriorLandscapeMesh } from '../world/exterior-landscape';
import type { TreeLandmarkReply } from '../world/tree-landmark.worker';
import { landmarkFog, landmarkTileSample, scenicGroundFog, scenicRootContact, type ScenicRootContact } from './scenic-tile';
import {
  TREE_CONTACT_SIZE, TREE_GRANDEUR, TREE_LANDMARK_FAR, TREE_LANDMARK_NATIVE, TREE_LANDMARK_FULL_NATIVE, TREE_LANDMARK_SCENIC_NEAR, treeLandmarkBounds, treeLandmarkStory, treeLodStep, treeGrandeur, treeCoarseWeight,
  type TreeLandmarkSource, type TreeLandmarkStep,
} from '../world/tree-landmark';

// Keep the roots full-size. Arch the top and fan the already connected branches out from their shoulders,
// so there is no seam where a larger, wider crown meets the trunk. Used in the depth pass as well as color.
const sculptTree = /* glsl */ `
  uniform vec3 treeBodyOrigin;
  uniform float grandeur, treeAir, seamY, seamCorrection;
  vec3 shapeTree(vec3 p) {
    // The relief sits 0.06 below grass to prevent z-fighting. Seat only the bottom
    // of the visual proxy just inside it, in both the colour and depth pass.
    if (p.y == treeBodyOrigin.y) p.y -= 0.08 * treeAir;
    if (grandeur <= 0.0) return p;
    vec3 local = p - treeBodyOrigin;
    float h = local.y;
    if (h <= 81.0) {
      // Draw the join slightly inside the live bark. The real mesh stays opaque and unmodified.
      float nearSeam = 1.0 - smoothstep(1.0, 11.0, abs(p.y - seamY));
      float rooted = smoothstep(4.0, 12.0, h) * (1.0 - smoothstep(76.0, 81.0, h));
      return p - vec3(local.x, 0.0, local.z) / max(length(local.xz), 1.0) * (1.45 * nearSeam * rooted * seamCorrection);
    }
    float r = length(local.xz);
    // Keep the entire shaft still. Beyond its shoulder the same bark and branch mesh fans laterally;
    // extend the dome upwards only above that shoulder, not by stretching the lower trunk.
    float boughs = smoothstep(81.0, 104.0, h);
    float crown = smoothstep(100.0, 117.0, h);
    float freeRadius = max(0.0, r - ${TREE_GRANDEUR.core}.0);
    float spread = freeRadius * (${TREE_GRANDEUR.branch} * boughs + ${TREE_GRANDEUR.crown.toFixed(2)} * crown);
    local.xz *= 1.0 + grandeur * spread / max(r, 1.0);
    float dome = smoothstep(${TREE_GRANDEUR.liftBase}.0, 127.0, h) * max(0.0, h - ${TREE_GRANDEUR.liftBase}.0);
    local.y += grandeur * ${TREE_GRANDEUR.lift.toFixed(2)} * dome;
    return local + treeBodyOrigin;
  }
`;

const contourVertex = (source: string) => source
  .replace('#include <common>', '#include <common>\n' + sculptTree)
  .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = shapeTree(transformed);');

export interface TreeNativeDetail {
  // Revision changes on each accepted chunk reply, including successful meshes that turn out to be empty.
  revision: number;
  // Same drawn rows as the chunk renderer; both bounds are in block coordinates.
  minY: number; maxY: number;
  grown: number;
  opaqueHandoff?: number;
  preferEditedNative?: boolean;
  ready: (x: number, y: number, z: number) => boolean;
}

/** Only the handoff between resolutions draws both tree meshes. The native voxel renderer wins at each ready chunk;
 *  the approximate shell stays behind the rest of the tree instead of vanishing a story at a time as you fly. */
export class TreeLandmark {
  private worker: Worker | null;
  private readonly terrainMaterial: THREE.MeshBasicMaterial;
  private readonly terrainStrength = { value: 0 };
  private readonly terrainStart = { value: 0 };
  private terrain: THREE.Mesh | null = null;
  private readonly contactWeight = { value: 0 };
  readonly groundContact: ScenicRootContact;
  private readonly depthModel: THREE.Mesh;
  private readonly treeAir = { value: 0 };
  private readonly coarseWeight = { value: 0 };
  private readonly grandeur = { value: 0 };
  private readonly barkTileBlend = { value: 0 };
  private readonly handoffNativeY = { value: 1e6 };
  private readonly seamY = { value: 0 };
  private readonly seamCorrection = { value: 0 };

  private readonly emptyGeometry = new THREE.BufferGeometry();
  private readonly models = new Map<TreeLandmarkStep, THREE.Mesh>();
  private readonly bounds;
  private readonly colsX: number;
  private readonly colsZ: number;
  private readonly mask: THREE.DataTexture;
  private readonly material: THREE.MeshBasicMaterial;
  private maskKey = '';
  private editCheck: { world: VoxelWorld; revision: number; edited: boolean } | null = null;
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
    const depth = new THREE.MeshBasicMaterial({ transparent: true, colorWrite: false, fog: false });
    const treeOrigin = new THREE.Vector3(source.sx >> 1, source.surfaceY + 1, source.sz >> 1);
    const shape = { treeAir: this.treeAir, coarseWeight: this.coarseWeight, barkTileBlend: this.barkTileBlend, handoffNativeY: this.handoffNativeY, seamY: this.seamY, seamCorrection: this.seamCorrection, treeBodyOrigin: { value: treeOrigin }, grandeur: this.grandeur };
    // Conservative frustum bounds for the largest shader-deformed silhouette, with no CPU work per frame.
    const rx = Math.max(treeOrigin.x - b.x0, b.x1 - treeOrigin.x);
    const rz = Math.max(treeOrigin.z - b.z0, b.z1 - treeOrigin.z);
    const cullPad = Math.hypot((TREE_GRANDEUR.branch + TREE_GRANDEUR.crown)
      * Math.max(0, Math.hypot(rx, rz) - TREE_GRANDEUR.core),
      TREE_GRANDEUR.lift * Math.max(0, b.y1 - treeOrigin.y - TREE_GRANDEUR.liftBase));
    // The tree fades into the actual atmosphere (e.g. moving clouds), not an opaque, monochrome cutout.
    // Once translucent, lay down the front skin in a depth-only pass after the opaque sky and terrain:
    // rear bark or overlapping leaves must not accumulate opacity when seen through the front layer.
    depth.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, shape);
      shader.vertexShader = contourVertex(shader.vertexShader);
    };
    this.depthModel = new THREE.Mesh(this.emptyGeometry, depth);
    this.depthModel.renderOrder = 0.9;
    this.depthModel.visible = false;
    this.parent.add(this.depthModel);
    this.material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, shape);
      shader.uniforms.treeNative = { value: this.mask };
      shader.uniforms.treeMaskOrigin = { value: new THREE.Vector3(b.x0, b.y0, b.z0) };
      shader.uniforms.treeMaskSize = { value: new THREE.Vector3(this.colsX, this.colsX * this.colsZ, b.y1 - b.y0) };
      shader.vertexShader = contourVertex(shader.vertexShader)
        .replace('#include <common>', '#include <common>\nattribute float coarse; varying float vCoarse; attribute vec3 landmarkSample; varying vec3 vLandmarkSample, vLandmarkWorld;')
        .replace('transformed = shapeTree(transformed);',
          'transformed = shapeTree(transformed);\nvCoarse = coarse; vLandmarkWorld = transformed;\nvLandmarkSample = landmarkSample;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vLandmarkSample, vLandmarkWorld; varying float vCoarse; uniform float treeAir, coarseWeight, barkTileBlend, handoffNativeY; uniform sampler2D treeNative; uniform vec3 treeMaskOrigin, treeMaskSize;' + landmarkFog)
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          // Complementary coverage in the narrow transition. Each pixel sees a
          // single opaque surface, including where the branch silhouettes differ.
          if (coarseWeight > 0.0 && coarseWeight < 1.0) {
            float threshold = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))));
            if ((threshold < coarseWeight) != (vCoarse > 0.5)) discard;
          }
          vec3 local = vLandmarkSample - treeMaskOrigin;
          vec2 column = floor(local.xz / ${CHUNK}.0);
          float u = (column.x + column.y * treeMaskSize.x + 0.5) / treeMaskSize.y;
          float v = (floor(local.y) + 0.5) / treeMaskSize.z;
          if (vLandmarkSample.y < handoffNativeY && texture2D(treeNative, vec2(u, v)).r > 0.5) discard;`)
        .replace('#include <map_fragment>', landmarkTileSample('vLandmarkWorld', 'treeAir') + /* glsl */ `
          #ifdef USE_MAP
          // The coarse sculpt keeps its silhouette, but near the real trunk use voxel-sized grain
          // instead of stretching one tile across a four-block face. Only the proxy uses this sample.
          if (barkTileBlend > 0.0 && vCoarse > 0.5) {
            vec2 grid = vec2(${ATLAS_COLS}.0, ${ATLAS_ROWS}.0);
            vec2 inTile = fract(vMapUv * grid);
            vec2 tile = floor(vMapUv * grid);
            vec2 repeatUV = (tile + vec2(0.02) + 0.96 * fract((inTile - 0.02) * (4.0 / 0.96))) / grid;
            vec2 du = 4.0 * dFdx(vMapUv), dv = 4.0 * dFdy(vMapUv);
            vec2 pixels = grid * ${TILE_PX}.0;
            float limit = ${TILE_PX}.0 / max(${TILE_PX}.0, max(length(du * pixels), length(dv * pixels)));
            vec4 original = textureGrad(map, vMapUv, dFdx(vMapUv), dFdy(vMapUv));
            vec4 repeated = textureGrad(map, repeatUV, du * limit, dv * limit);
            float shaft = 1.0 - smoothstep(54.0, 81.0, vLandmarkWorld.y - ${source.surfaceY + 1}.0);
            diffuseColor *= mix(vec4(1.0), max(repeated, vec4(0.01)) / max(original, vec4(0.01)), shaft * barkTileBlend);
          }
          #endif` )
        .replace('#include <fog_fragment>', `#ifdef USE_FOG
          float d = landmarkRange;
          float height = vLandmarkWorld.y - ${source.surfaceY + 1}.0;
          float air = scenicMist(d);
          float crown = air * (0.44 + 0.45 * smoothstep(245.0, 800.0, d));
          float haze = treeAir * landmarkMist(height, 86.0, crown, air);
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
      g.setAttribute('coarse', new THREE.BufferAttribute(new Uint8Array(data.positions.length / 3).fill(data.step === 4 ? 1 : 0), 1));
      g.setAttribute('landmarkSample', new THREE.BufferAttribute(data.sample, 3));
      g.setIndex(new THREE.BufferAttribute(data.indices, 1));
      g.computeBoundingSphere();
      g.boundingSphere!.radius += cullPad;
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

  hasLiveTreeEdits(world: VoxelWorld, height: number) {
    if (this.editCheck?.world !== world || this.editCheck.revision !== world.version) {
      const { sx, sz, surfaceY } = this.source;
      this.editCheck = { world, revision: world.version,
        edited: world.hasPlayEditsInTree(sx >> 1, sz >> 1, surfaceY + 1, height, 96) };
    }
    return this.editCheck.edited;
  }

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
    this.contactWeight.value = this.groundContact.strength = THREE.MathUtils.smoothstep(distance, TREE_LANDMARK_SCENIC_NEAR, 216)
      * (1 - THREE.MathUtils.smoothstep(distance, 390, 650));
    if (!this.terrain) return 0;
    // At great range the natural belt of fog should swallow the land, not uncover a broad low-poly floor.
    this.terrainStrength.value = THREE.MathUtils.smoothstep(distance, TREE_LANDMARK_SCENIC_NEAR, TREE_LANDMARK_SCENIC_NEAR + 28)
      * (1 - THREE.MathUtils.smoothstep(distance, 760, 1040));
    this.terrainStart.value = nativeRadius;
    this.terrain.visible = this.terrainStrength.value > 0;
    return this.terrainStrength.value;
  }

  show(distance: number, detail: TreeNativeDetail) {
    this.treeAir.value = THREE.MathUtils.smoothstep(distance, TREE_LANDMARK_SCENIC_NEAR, 280);
    this.grandeur.value = treeGrandeur(distance);
    this.barkTileBlend.value = 1 - THREE.MathUtils.smoothstep(distance, 103, 180);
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
    const blend = this.coarseWeight.value = this.models.size === 2 ? treeCoarseWeight(distance) : 1;
    for (const [resolution, model] of this.models)
      model.visible = this.models.size === 1 || (resolution === 2 ? blend < 1 : blend > 0);
    this.depthModel.visible = step !== null && distance > 520;
    if (!step) return;
    const native = distance < TREE_LANDMARK_NATIVE || detail.preferEditedNative === true;
    const minRow = Math.floor(detail.minY / CHUNK), maxRow = Math.ceil(detail.maxY / CHUNK) - 1;
    // A small opaque skirt on the proxy seals cut faces while the depth test selects a single surface.
    this.handoffNativeY.value = detail.opaqueHandoff === undefined ? 1e6 : detail.opaqueHandoff - 5;
    this.seamY.value = detail.opaqueHandoff ?? 0;
    this.seamCorrection.value = detail.opaqueHandoff === undefined ? 0
      : THREE.MathUtils.smoothstep(distance, TREE_LANDMARK_FULL_NATIVE, 94) * (1 - THREE.MathUtils.smoothstep(distance, 97, TREE_LANDMARK_NATIVE));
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
    for (const model of this.models.values()) model.visible = false;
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

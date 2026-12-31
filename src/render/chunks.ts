// World chunk meshes. Meshing runs in a Web Worker; this side only builds the geometries.
// Two layers per chunk, each with its own dirty set and budget so a flood never delays the
// feedback of breaking a block: blocks (opaque) and elements (water translucent, drawn after
// everything opaque; lava full-bright; fire alpha-tested). Element textures animate by offset.

import * as THREE from 'three';
import type { VoxelSpace } from '../world/space';
import { CHUNK, chunkKey, parseChunkKey } from '../world/world';
import { meshChunk, type MeshData } from '../world/mesher';
import { meshLayer } from '../world/elem-mesher';
import type { MeshRequest } from '../world/mesher.worker';
import type { Plain, TrimZone, Wear } from '../content/tile-variants';
import { adornments, HALL_SIGHTS, trimEnd, type TrimCuts } from './adornments';
import { elementTextures } from './element-textures';
import { scenicGroundFog, scenicRootContact, scenicTileSample, type ScenicRootContact } from './scenic-tile';
import { fillMountainNativeMask, mountainHandoffFog, type MountainMaskBounds } from './mountain-handoff';

type Layer = 'blocks' | 'elem';
type Reply = MeshData & { key: string; version: number; layer: Layer; groups: [number, number][] | null };

/** Fire frames per second (DECISIONS §3.8: 4 frames at 8 fps, shape change only). */
const FIRE_FPS = 8;
/** How far round the viewer the formula ground outside the stored world (the surface and its
 *  mountains) is meshed, in blocks: a little past the camera's far plane at the surface's fog. */
export const OUTER_VIEW = 176;
export const EXTERIOR_VIEW = 224;
export const EXTERIOR_VOID_VIEW = 144;
export const VOID_VIEW = 96;

// An outer request can generate several terrain columns synchronously before it reaches the worker.
// Drain the same queue over short slices instead of using the inner-world 48-chunk burst at cold arrival.
const OUTER_PREP_MS: Readonly<Record<Layer, number>> = { blocks: 6, elem: 3 };

/**
 * Whether a dirty chunk can be dropped without meshing (docs/architecture/SKY.md §3.1, the ghost
 * mesh [M1]): only when it is empty and no mesh exists for its key. A chunk emptied by removing its
 * last block still has a mesh, so it must be sent (the worker's empty reply removes that mesh).
 */
export function skipChunk(empty: boolean, hasMesh: boolean): boolean {
  return empty && !hasMesh;
}


const LOCAL_MESH_MS = 12;

const idleMeshers: { worker: Worker; owed: number }[] = [];

export class ChunkRenderer {
  private meshes: Record<Layer, Map<string, THREE.Mesh>> = { blocks: new Map(), elem: new Map() };
  private version: Record<Layer, Map<string, number>> = { blocks: new Map(), elem: new Map() };
  private inFlight: Record<Layer, Set<string>> = { blocks: new Set(), elem: new Set() };
  private worker: Worker | null;
  private owed = 0;
  readonly material: THREE.MeshBasicMaterial;
  private elemMaterials: THREE.MeshBasicMaterial[];
  /** The water's material: it sits in the rooms' shade like the blocks (lava and fire give their own light and keep it). */
  get waterMaterial(): THREE.MeshBasicMaterial { return this.elemMaterials[0]!; }
  private tex = elementTextures();
  private rows: [number, number] | null = null;
  /** The formula ground's chunks meshed round the viewer, and the chunk column the viewer was in. */
  private outerKeys = new Set<string>();
  private outerAt = '';
  /** Released for another realm (releaseMeshes): nothing is sent or built until remeshAll. */
  private held = false;
  private blockRevision = 0;
  private exteriorAtlas: THREE.Texture | null = null;
  private readonly storedCeiling = { value: 1e6 };
  private readonly scenic = { value: false };
  private readonly groundHorizon = { value: 0 };
  private readonly mountainFog = { value: new THREE.Vector3() };
  private readonly rootContactMap = { value: null as THREE.DataTexture | null };
  private readonly rootContactOrigin = { value: new THREE.Vector3() };
  private readonly rootContactStrength = { value: 0 };

  private plain: Plain[] | undefined;
  private zones: readonly TrimZone[] = [];
  private bare: readonly Plain[] = [];
  private readonly trimmed = new Map<string, TrimCuts>();
  private trimEye: { x: number; y: number; z: number } | null = null;
  private trimDetail = 0;

  constructor(private world: VoxelSpace, private scene: THREE.Object3D, private readonly atlas: THREE.Texture, private perFrame = 4, private elemPerFrame = 3) {
    this.material = new THREE.MeshBasicMaterial({ map: atlas, vertexColors: true });
    if (world.outerChunk) {
      this.material.onBeforeCompile = shader => {
        shader.uniforms.storedCeiling = this.storedCeiling;
        shader.uniforms.scenicTiles = this.scenic;
        shader.uniforms.groundHorizon = this.groundHorizon;
        shader.uniforms.mountainFog = this.mountainFog;
        shader.uniforms.rootContactMap = this.rootContactMap;
        shader.uniforms.rootContactOrigin = this.rootContactOrigin;
        shader.uniforms.rootContactStrength = this.rootContactStrength;
        shader.uniforms.storedExtent = { value: new THREE.Vector2(world.ncx * CHUNK, world.ncz * CHUNK) };
        shader.vertexShader = 'varying vec3 vChunkWorld;\n' + shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nvChunkWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        shader.fragmentShader = 'varying vec3 vChunkWorld; uniform float storedCeiling, groundHorizon; uniform vec2 storedExtent; uniform bool scenicTiles; uniform vec3 mountainFog;\n' + scenicGroundFog + scenicRootContact + mountainHandoffFog
          + shader.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
            if (vChunkWorld.y > storedCeiling && all(greaterThanEqual(vChunkWorld.xz, vec2(0.0)))
              && all(lessThanEqual(vChunkWorld.xz, storedExtent))) discard;`)
          .replace('#include <map_fragment>', `if (scenicTiles) {
            float mountainFootprint = 1.0;
            if (mountainFog.z > 0.0) {
              float range = distance(cameraPosition.xz, vChunkWorld.xz);
              mountainFootprint += mountainFog.z * mountainHandoffWeight(range, distance(vChunkWorld.xz, mountainFog.xy));
            }
            ${scenicTileSample('mountainFootprint')}
          } else {
            #include <map_fragment>
          }
          diffuseColor.rgb *= rootContactAt(vChunkWorld);`)
          .replace('#include <fog_fragment>', `#ifdef USE_FOG
            float originalMist = smoothstep(fogNear, fogFar, vFogDepth);
            if (groundHorizon > 0.0) {
              float landscapeMist = scenicMist(distance(cameraPosition.xz, vChunkWorld.xz));
              originalMist = mix(originalMist, landscapeMist, groundHorizon);
            }
            if (mountainFog.z > 0.0) {
              float range = distance(cameraPosition.xz, vChunkWorld.xz);
              float weight = mountainFog.z * mountainHandoffWeight(range, distance(vChunkWorld.xz, mountainFog.xy));
              originalMist = mix(originalMist, scenicMist(range), weight);
            }
            gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, originalMist);
          #endif`);
      };
    }
    this.elemMaterials = [
      new THREE.MeshBasicMaterial({ map: this.tex.water, vertexColors: true, transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide }),
      new THREE.MeshBasicMaterial({ map: this.tex.lava, vertexColors: true, side: THREE.DoubleSide }),
      new THREE.MeshBasicMaterial({ map: this.tex.fire, transparent: true, alphaTest: 0.5, depthWrite: false, side: THREE.DoubleSide }),
    ];
    const idle = idleMeshers.pop();
    this.worker = idle?.worker ?? new Worker(new URL('../world/mesher.worker.ts', import.meta.url), { type: 'module' });
    this.owed = idle?.owed ?? 0;
    let late = this.owed;
    this.worker.onmessage = (e: MessageEvent<Reply>) => {
      this.owed--;
      if (late > 0) late--;
      else this.receive(e.data);
    };
    this.worker.onerror = () => this.loseWorker();
  }

  /** The same palette and nearest magnification, but suppress shimmering in minified outside blocks. */
  get scenicAtlas() {
    if (!this.exteriorAtlas) {
      this.exteriorAtlas = this.atlas.clone();
      this.exteriorAtlas.minFilter = THREE.NearestMipmapLinearFilter;
      this.exteriorAtlas.generateMipmaps = true;
      this.exteriorAtlas.needsUpdate = true;
    }
    return this.exteriorAtlas;
  }

  /** Only the very bottom tree row overlaps the ground chunk. Clip its above-ground faces when the LOD takes over. */
  setExteriorLook(exterior: boolean, ceiling = 1e6, groundHorizon = 0, rootContact?: ScenicRootContact) {
    this.material.map = exterior ? this.scenicAtlas : this.atlas;
    this.scenic.value = exterior;
    this.mountainFog.value.z = 0;
    this.groundHorizon.value = groundHorizon;
    this.rootContactStrength.value = rootContact?.strength ?? 0;
    if (rootContact && this.rootContactMap.value !== rootContact.map) {
      this.rootContactMap.value = rootContact.map;
      this.rootContactOrigin.value.copy(rootContact.origin);
    } else if (!rootContact) this.rootContactMap.value = null;
    this.storedCeiling.value = ceiling;
  }

  setMountainHandoff(x: number, z: number, reveal: number) {
    this.mountainFog.value.set(x, z, reveal);
  }

  get mountainCoverageKey() { return `${this.outerAt}:${this.blockRevision}`; }

  mountainNativeMask(pixels: Uint8Array, bounds: MountainMaskBounds, minRow: number) {
    fillMountainNativeMask(pixels, bounds, this.outerKeys, (x, y, z) => this.nativeBlockReady(x, y, z), minRow);
  }

  /** Sends dirty chunks off to be meshed: at most `perFrame` block chunks and `elemPerFrame` element chunks. */
  update() {
    if (this.held) return;
    this.send('blocks', this.world.dirty, this.perFrame);
    this.send('elem', this.world.elemDirty, this.elemPerFrame);
  }

  /** A frozen picture only needs the loaded cells that can contribute pixels within its fog. */
  prepareBackdrop(camera: THREE.PerspectiveCamera, far: number): boolean {
    camera.updateMatrixWorld();
    const frustum = new THREE.Frustum().setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    const box = new THREE.Box3();
    const visible = (key: string) => {
      if (!this.loaded(key)) return false;
      const [x, y, z] = parseChunkKey(key);
      box.min.set(x * CHUNK, y * CHUNK, z * CHUNK);
      box.max.copy(box.min).addScalar(CHUNK);
      return box.distanceToPoint(camera.position) <= far && frustum.intersectsBox(box);
    };
    this.send('blocks', this.world.dirty, this.perFrame, visible);
    this.send('elem', this.world.elemDirty, this.elemPerFrame, visible);
    for (const keys of [this.world.dirty, this.world.elemDirty, this.inFlight.blocks, this.inFlight.elem]) {
      for (const key of keys) if (visible(key)) return false;
    }
    return true;
  }

  /** Animates the elements: water and lava drift, fire steps through its frames. */
  animate(time: number) {
    this.tex.water.offset.set(time * 0.05, time * 0.03);
    this.tex.lava.offset.set(time * 0.012, time * 0.008);
    this.tex.fire.offset.x = (Math.floor(time * FIRE_FPS) % 4) * 0.25;
  }

  private send(layer: Layer, dirty: Set<string>, max: number, include?: (key: string) => boolean) {
    let n = 0;
    let outerDeadline: number | undefined;
    const localDeadline = this.worker ? Infinity : performance.now() + LOCAL_MESH_MS;
    for (const key of dirty) {
      if (n >= max || (n > 0 && performance.now() >= localDeadline)) break;
      if (this.inFlight[layer].has(key)) continue; // it will be sent again once the reply arrives
      if (!this.loaded(key)) { dirty.delete(key); continue; }
      const [cx, cy, cz] = parseChunkKey(key);
      const outer = this.world.outerChunk?.(cx, cz) === true;
      // A budget is soft per request: always try the first eligible outer chunk, even when it is slow.
      // Keep later work in its original nearest-first queue. Don't delay an inner edit behind that queue.
      if (outer && outerDeadline !== undefined && performance.now() >= outerDeadline) continue;
      if (include && !include(key)) continue;
      dirty.delete(key);
      if (outer && outerDeadline === undefined) outerDeadline = performance.now() + OUTER_PREP_MS[layer];
      // a world that knows its empty chunks (the sky) spares the worker; the dungeon's does not offer it
      if (this.world.emptyChunk && skipChunk(this.world.emptyChunk(cx, cy, cz), this.meshes[layer].has(key))) {
        if (outer && layer === 'blocks') this.blockRevision++;
        continue;
      }
      const v = (this.version[layer].get(key) ?? 0) + 1;
      this.version[layer].set(key, v);
      const req: MeshRequest = {
        key, version: v, layer, size: CHUNK, wear: this.wearOf(cx, cy, cz),
        padded: this.world.paddedChunk(cx, cy, cz), elem: this.world.paddedChunk(cx, cy, cz, true),
      };
      if (this.worker) {
        this.inFlight[layer].add(key);
        this.owed++;
        this.worker.postMessage(req, [req.padded.buffer, req.elem.buffer]);
      } else this.receive(meshLayer(req));
      n++;
    }
  }

  weather(plain: readonly Plain[] = []) { this.plain = [...(this.plain ?? []), ...plain]; }

  adorn(zones: readonly TrimZone[], bare: readonly Plain[]) { this.zones = zones; this.bare = bare; }

  trimAround(eye: { x: number; y: number; z: number }, detail = 0) {
    const old = this.trimEye;
    if (old && detail === this.trimDetail && Math.hypot(old.x - eye.x, old.y - eye.y, old.z - eye.z) < 4) return;
    this.trimEye = { x: eye.x, y: eye.y, z: eye.z };
    this.trimDetail = detail;
    for (const [key, cuts] of this.trimmed) this.trimRange(key, cuts);
  }

  private trimRange(key: string, cuts: TrimCuts) {
    const g = this.meshes.blocks.get(key)?.geometry, eye = this.trimEye;
    if (!g) { this.trimmed.delete(key); return; }
    const past = (v: number, c: number) => Math.max(c * CHUNK - v, 0, v - (c + 1) * CHUNK), [cx, cy, cz] = parseChunkKey(key);
    cuts.far = eye ? Math.hypot(past(eye.x, cx), past(eye.y, cy), past(eye.z, cz)) : 0;
    g.setDrawRange(0, cuts.far < HALL_SIGHTS[this.trimDetail]! ? Infinity : trimEnd(cuts, this.trimDetail));
  }

  private wearOf(cx: number, cy: number, cz: number): Wear | undefined {
    if (!this.plain) return undefined;
    const [x, y, z] = [cx * CHUNK, cy * CHUNK, cz * CHUNK];
    const meets = (b: Plain) => b.x0 < x + CHUNK && b.x1 > x && b.y0 < y + CHUNK && b.y1 > y && b.z0 < z + CHUNK && b.z1 > z;
    return { origin: [x, y, z], plain: this.plain.filter(meets), zones: this.zones.filter(meets), bare: this.bare.filter(meets) };
  }

  remeshNow(keys: string[]) {
    if (this.held) return;
    for (const key of keys) {
      if (!this.world.dirty.has(key) || !this.loaded(key)) continue;
      this.world.dirty.delete(key);
      const [cx, cy, cz] = parseChunkKey(key);
      const v = (this.version.blocks.get(key) ?? 0) + 1;
      this.version.blocks.set(key, v);
      const m = meshChunk(this.world.paddedChunk(cx, cy, cz), CHUNK, this.world.paddedChunk(cx, cy, cz, true), this.wearOf(cx, cy, cz));
      this.receive({ ...m, key, version: v, layer: 'blocks', groups: null });
    }
  }

  private loseWorker() {
    this.worker?.terminate();
    this.worker = null;
    for (const key of this.inFlight.blocks) this.world.dirty.add(key);
    for (const key of this.inFlight.elem) this.world.elemDirty.add(key);
    this.inFlight.blocks.clear();
    this.inFlight.elem.clear();
  }

  get blocksBusy() { return this.inFlight.blocks.size > 0 || this.world.dirty.size > 0; }

  get busy() {
    return this.inFlight.blocks.size > 0 || this.world.dirty.size > 0 || this.inFlight.elem.size > 0 || this.world.elemDirty.size > 0;
  }

  private receive(d: Reply) {
    const layer = d.layer;
    this.inFlight[layer].delete(d.key);
    if (this.held || d.version !== this.version[layer].get(d.key) || !this.loaded(d.key)) return;
    if (layer === 'blocks') this.blockRevision++;
    const meshes = this.meshes[layer];
    const old = meshes.get(d.key);
    if (old) { old.geometry.dispose(); this.scene.remove(old); meshes.delete(d.key); }
    if (!d.indices.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(d.positions, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(d.uvs, 2));
    g.setAttribute('color', new THREE.BufferAttribute(d.colors, 3));
    g.setIndex(new THREE.BufferAttribute(d.indices, 1));
    if (d.groups) d.groups.forEach(([start, count], i) => { if (count) g.addGroup(start, count, i); });
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, layer === 'blocks' ? this.material : this.elemMaterials);
    // translucent water after everything opaque
    if (layer === 'elem') m.renderOrder = 2;
    const [cx, cy, cz] = parseChunkKey(d.key);
    m.position.set(cx * CHUNK, cy * CHUNK, cz * CHUNK);
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    this.scene.add(m);
    meshes.set(d.key, m);
    if (layer !== 'blocks') return;
    if (d.bare === undefined) this.trimmed.delete(d.key);
    else {
      const cuts: TrimCuts = { bare: d.bare, hall: d.hall ?? d.bare, full: d.indices.length, far: 0 };
      m.onBeforeRender = () => adornments.trim(cuts, this.trimDetail);
      this.trimmed.set(d.key, cuts);
      this.trimRange(d.key, cuts);
    }
  }

  dispose() {
    if (this.worker) {
      const idle = { worker: this.worker, owed: this.owed };
      idle.worker.onmessage = () => { idle.owed--; };
      idle.worker.onerror = () => {
        idle.worker.terminate();
        const i = idleMeshers.indexOf(idle);
        if (i >= 0) idleMeshers.splice(i, 1);
      };
      idleMeshers.push(idle);
      this.worker = null;
    }
    this.held = true;
    for (const layer of ['blocks', 'elem'] as Layer[]) {
      for (const m of this.meshes[layer].values()) { m.geometry.dispose(); this.scene.remove(m); }
      this.meshes[layer].clear();
    }
    this.material.dispose();
    this.exteriorAtlas?.dispose();
    for (const m of this.elemMaterials) m.dispose();
    for (const t of Object.values(this.tex)) t.dispose();
  }

  /** Lets every chunk mesh go (the realm loader, docs/architecture/REALMS.md): their geometries are disposed and replies
   *  still on their way are dropped. The world's voxels stay: `remeshAll` builds the meshes again from them. */
  releaseMeshes() {
    for (const layer of ['blocks', 'elem'] as Layer[]) {
      for (const m of this.meshes[layer].values()) { m.geometry.dispose(); this.scene.remove(m); }
      this.meshes[layer].clear();
      for (const key of this.inFlight[layer]) this.version[layer].set(key, (this.version[layer].get(key) ?? 0) + 1);
      this.inFlight[layer].clear();
    }
    this.outerKeys = new Set();
    this.outerAt = '';
    this.held = true;
    this.blockRevision++;
  }

  /** Marks every loaded chunk to be meshed again (after `releaseMeshes`); `busy` stays true until they are. */
  remeshAll() {
    this.held = false;
    const r0 = this.rows ? this.rows[0] : 0, r1 = this.rows ? this.rows[1] : this.world.ncy - 1;
    for (let cy = r0; cy <= r1; cy++) for (let cz = 0; cz < this.world.ncz; cz++) for (let cx = 0; cx < this.world.ncx; cx++) {
      this.world.dirty.add(chunkKey(cx, cy, cz));
      this.world.elemDirty.add(chunkKey(cx, cy, cz));
    }
  }

  /** How many chunk meshes exist now (the realm round trip checks it never grows). */
  get meshCount() { return this.meshes.blocks.size + this.meshes.elem.size; }

  /** Streams the formula ground outside the stored world round (x, z): the chunks within
   *  OUTER_VIEW are queued nearest first, the ones left behind lose their meshes. Cheap when the
   *  viewer stays in the same chunk column. */
  streamOuter(x: number, z: number, view = OUTER_VIEW, deep = false) {
    if (!this.world.outerChunksNear) return;
    const at = `${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)},${view},${deep ? 1 : 0},${this.world.outerVersion?.() ?? 0}`;
    if (at === this.outerAt) return;
    this.outerAt = at;
    const next = new Set(this.world.outerChunksNear(x, z, view, deep).map(([cx, cy, cz]) => chunkKey(cx, cy, cz)));
    for (const key of this.outerKeys) {
      if (next.has(key)) continue;
      for (const layer of ['blocks', 'elem'] as Layer[]) {
        const m = this.meshes[layer].get(key);
        if (m) { m.geometry.dispose(); this.scene.remove(m); this.meshes[layer].delete(key); }
      }
    }
    for (const key of next) if (!this.outerKeys.has(key)) { this.world.dirty.add(key); this.world.elemDirty.add(key); }
    this.outerKeys = next;
  }

  setLoadedRange(y0: number, y1: number) {
    const r0 = Math.max(0, Math.floor(y0 / CHUNK)), r1 = Math.min(this.world.ncy - 1, Math.floor(y1 / CHUNK));
    const old = this.rows;
    if (old && old[0] === r0 && old[1] === r1) return;
    this.rows = [r0, r1];
    this.blockRevision++;
    for (const layer of ['blocks', 'elem'] as Layer[]) for (const [key, m] of this.meshes[layer]) {
      if (this.loaded(key)) continue;
      m.geometry.dispose(); this.scene.remove(m); this.meshes[layer].delete(key);
    }
    for (let cy = r0; cy <= r1; cy++) {
      if (old && cy >= old[0] && cy <= old[1]) continue;
      for (let cz = 0; cz < this.world.ncz; cz++) for (let cx = 0; cx < this.world.ncx; cx++) {
        this.world.dirty.add(chunkKey(cx, cy, cz));
        this.world.elemDirty.add(chunkKey(cx, cy, cz));
      }
    }
  }

  private loaded(key: string) {
    const [cx, cy, cz] = parseChunkKey(key);
    // the formula ground outside the stored world is loaded only round the viewer
    if (this.world.outerChunk?.(cx, cz)) return this.outerKeys.has(key);
    if (!this.rows) return true;
    return cy >= this.rows[0] && cy <= this.rows[1];
  }

  get nativeBlockRevision() { return this.blockRevision; }

  /** A ready empty chunk also owns its pixels: mined blocks must not reappear in the landmark. */
  nativeBlockReady(cx: number, cy: number, cz: number) {
    const key = chunkKey(cx, cy, cz);
    return !this.held && this.loaded(key)
      && (this.meshes.blocks.has(key) || (!this.world.dirty.has(key) && !this.inFlight.blocks.has(key)));
  }

  /** Only draw chunks whose rows overlap [y0, y1] (floors far above or below stay hidden). `outer`:
   *  draw the terrain outside the stored world (the mountains) at any height above y0, or not at all. */
  setVisibleRange(y0: number, y1: number, outer = false, outerY0 = y0, storedY1 = y1) {
    for (const layer of ['blocks', 'elem'] as Layer[]) for (const [key, m] of this.meshes[layer]) {
      const [cx, cyi, cz] = parseChunkKey(key), cy = cyi * CHUNK;
      m.visible = this.world.outerChunk?.(cx, cz) ? outer && cy + CHUNK > outerY0 : cy + CHUNK > y0 && cy < storedY1;
    }
  }

  get triangles() {
    let t = 0;
    for (const layer of ['blocks', 'elem'] as Layer[]) for (const m of this.meshes[layer].values()) t += (m.geometry.index?.count ?? 0) / 3;
    return t;
  }
}

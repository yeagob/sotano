// The rooms' torch light (issue #502, owner 2026-12-06: "extend it to every floor"). Below ground the world sits in shade
// and the torches on each room's walls are its light: a pool that falls off with distance and turns with the face it
// lights, masked to its own room so a wall stops it (light passes only through a doorway's soft edge). No scene light:
// one shader patch on the chunk material (and the doors), fed each frame from the rooms nearest the eye.
// The living record of every number here is docs/art/LIGHTING.md (§3); change it in the same change.

import * as THREE from 'three';
import { pal, type PalToken } from '../content/palette';
import { zoneOf } from '../content/levels';
import { ambientAt, brightnessMultiplier, EVEN_AMBIENT, EVEN_FLATTEN, lightSourceScale } from './brightness';

/**
 * Rooms and torches the shader can hold at once: the rooms nearest the eye, and up to `SOURCES_PER_ROOM` torches of each in
 * that room's own slots (a room has one to four wall lamps; the Sanctuary three fixtures). A fragment evaluates only the
 * torches of the rooms whose box reaches it, so its cost is that of one room's torches, not of every torch held.
 */
export const MAX_ROOMS = 8;
export const SOURCES_PER_ROOM = 4;
export const MAX_SOURCES = MAX_ROOMS * SOURCES_PER_ROOM;
/** Within this many blocks of a wall, floor or ceiling, a face borrows that surface's normal, so corners meet without a cut. */
export const ROOM_BEND = 1.6;

/** Each zone's mood (ROOM-LIGHT.md: floors are told apart by their light, not only made darker). */
export interface FloorMood {
  /** How much of a surface's colour survives where no torch reaches. */
  readonly ambient: number;
  /** The flame's colour on the walls. */
  readonly fire: PalToken;
  /** How far the light carries: 1 is the Roots' reach; lower is a tighter pool. */
  readonly reach: number;
  /** How strong a torch is. */
  readonly energy: number;
}

/** By zone (0 the Roots, 1 to 5 the depths: levels.ts ZONES). */
export const FLOOR_MOODS: readonly FloorMood[] = [
  { ambient: 0.098, fire: 'light.ember', reach: 1.0, energy: 1.0 },   // the Roots: broad, low amber (owner, 2026-12-06)
  { ambient: 0.083, fire: 'light.hot', reach: 1.1, energy: 0.95 },    // Limbo and the Winds: a pale, wide light
  { ambient: 0.075, fire: 'light.gold', reach: 0.92, energy: 1.0 },   // Rain and Weights: gold, a little tighter
  { ambient: 0.068, fire: 'light.ember', reach: 0.86, energy: 1.05 }, // Marsh and Walls: deep amber in deeper shade
  { ambient: 0.06, fire: 'light.hot', reach: 0.8, energy: 1.1 },      // Rivers and Ditches: hard, short pools
  { ambient: 0.075, fire: 'light.core', reach: 1.0, energy: 0.9 },    // Ice: a pale core-white light on the frozen bottom
];

export function moodOf(floor: number): FloorMood {
  return FLOOR_MOODS[Math.max(0, Math.min(FLOOR_MOODS.length - 1, zoneOf(floor)))]!;
}

/**
 * The mesher's baked face shade (src/world/mesher.ts FACES), written as one continuous function of the normal:
 * x faces 0.8, z faces 0.65, top 1.0, bottom 0.5. On a cardinal normal it is the baked value exactly; on a normal bent
 * between two faces it blends them, so two faces meeting at a corner reach the same value on the seam.
 */
export function softShade(n: readonly [number, number, number]): number {
  const [x, y, z] = n;
  const len2 = x * x + y * y + z * z || 1;
  return (0.8 * x * x + 0.65 * z * z + (y > 0 ? 1.0 : 0.5) * y * y) / len2;
}

/**
 * The normal a face of a room uses for its light: its own, plus the normal of every other room surface (the four walls,
 * the floor, the ceiling) weighted by how close that surface's plane is. Two faces meeting at a seam get the same result.
 */
export function bentNormal(
  n: readonly [number, number, number], p: readonly [number, number, number],
  bounds: readonly [number, number, number, number], y0: number, y1: number, reach = ROOM_BEND,
): [number, number, number] {
  const m: [number, number, number] = [n[0], n[1], n[2]];
  const add = (sx: number, sy: number, sz: number, d: number) => {
    if (n[0] * sx + n[1] * sy + n[2] * sz > 0.5) return;
    const w = 1 - smooth(0, reach, Math.abs(d));
    m[0] += sx * w; m[1] += sy * w; m[2] += sz * w;
  };
  add(1, 0, 0, p[0] - bounds[0]); add(-1, 0, 0, bounds[2] - p[0]);
  add(0, 0, 1, p[2] - bounds[1]); add(0, 0, -1, bounds[3] - p[2]);
  add(0, 1, 0, p[1] - y0); add(0, -1, 0, y1 - p[1]);
  const l = Math.hypot(m[0], m[1], m[2]) || 1;
  return [m[0] / l, m[1] / l, m[2] / l];
}

function smooth(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** A room as the light knows it: its box (interior faces) and its floor number. */
const TEMPLE_MOOD: FloorMood = { ambient: 0.56, fire: 'light.ember', reach: 2.1, energy: 1.25 };

export interface LitRoom {
  readonly centralTemple?: boolean;
  readonly id: number;
  readonly floor: number;
  readonly x0: number; readonly z0: number; readonly x1: number; readonly z1: number;
  readonly y0: number; readonly y1: number;
}

/** A torch: where its flame is, the room it lights, and its strength this frame (set by its owner, 0 when out). */
export interface LightSource {
  readonly room: number;
  x: number; y: number; z: number;
  /** A fixed weight (the Sanctuary's pendant is brighter than a sconce). */
  readonly weight: number;
  energy: number;
}

/** The distance from a point to a room's box (0 inside). */
export function roomDistance(r: LitRoom, x: number, y: number, z: number): number {
  const dx = Math.max(r.x0 - x, 0, x - r.x1), dy = Math.max(r.y0 - y, 0, y - r.y1), dz = Math.max(r.z0 - z, 0, z - r.z1);
  return Math.hypot(dx, dy, dz);
}

let scratch = new Float64Array(64);

/**
 * The rooms the shader holds this frame: the `max` nearest the point, nearest first (ties by id), written into `out`.
 * Pure and allocation-free once warm (a selection over a reused distance buffer): the test reads it.
 */
export function nearestRooms(rooms: readonly LitRoom[], x: number, y: number, z: number, out: LitRoom[], max = MAX_ROOMS): LitRoom[] {
  out.length = 0;
  if (scratch.length < rooms.length) scratch = new Float64Array(rooms.length * 2);
  for (let i = 0; i < rooms.length; i++) scratch[i] = roomDistance(rooms[i]!, x, y, z);
  for (let k = 0; k < max && k < rooms.length; k++) {
    let pick = -1;
    for (let i = 0; i < rooms.length; i++) {
      if (scratch[i]! === Infinity) continue;
      if (pick < 0 || scratch[i]! < scratch[pick]! || (scratch[i] === scratch[pick] && rooms[i]!.id < rooms[pick]!.id)) pick = i;
    }
    if (pick < 0) break;
    out.push(rooms[pick]!);
    scratch[pick] = Infinity;
  }
  return out;
}

/**
 * The uniforms and the set of patched materials, one for the page: a run builds a new RoomLight, but shared materials
 * (the chest's, a projection's) outlive it and keep the patch they were compiled with, so every RoomLight writes here.
 * One RoomLight lives at a time (sotano-realms).
 */
export const createLightStore = () => ({
  bounds: Array.from({ length: MAX_ROOMS }, () => new THREE.Vector4(0, 0, 0, 0)),
  // floor y, ceiling y and the room's weight (its fade at the edge of the held set)
  spans: Array.from({ length: MAX_ROOMS }, () => new THREE.Vector3(0, -1, 0)),
  sources: Array.from({ length: MAX_SOURCES }, () => new THREE.Vector4()),
  mood: new THREE.Vector4(1, 1, 1, 0),
  fire: new THREE.Color(),
  top: { value: -1e9 },
  on: { value: 0 },
  objects: { value: 1 },
  even: { value: 0 },
  hole: new THREE.Vector4(0, 0, 0, -1e9),
  patched: new WeakSet<THREE.Material>(),
});
export type LightStore = ReturnType<typeof createLightStore>;
const SHARED: LightStore = createLightStore();

/** No room light in this world (the sandbox, the classic light): every material patched before goes back to its own light. */
export function roomLightOff() { SHARED.on.value = 0; }

/**
 * A held room's weight: 1 well inside the held set, falling to 0 as its distance from the eye reaches that of the first
 * room left out (`out`), over `ROOM_FADE` blocks. The two swap places at the same distance, where both weigh 0, so a
 * room's light never jumps when it enters or leaves the set (owner, 2026-12-06: a sudden jump of light far away).
 */
export function roomWeight(d: number, out: number): number {
  if (!Number.isFinite(out)) return 1;
  return Math.max(0, Math.min(1, (out - d) / ROOM_FADE));
}

/** The width of that fade, in blocks; and how much of the gap to the new floor's mood is closed each frame. */
export const ROOM_FADE = 8;
export const MOOD_EASE = 0.05;

export class RoomLight {
  /** Off: the shader keeps the classic light (the graphics switch "Torch light"). */
  enabled = true;
  /** The brightness multiplier (brightness.ts): scales the ambient light of every floor. */
  private multiplier = 1;
  /** The torches' emission at this brightness (brightness.ts): 1 at the default, 0 once they have switched off. */
  private sourceScale = 1;
  private readonly rooms: LitRoom[] = [];
  private readonly sources: LightSource[] = [];
  private readonly near: LitRoom[] = [];
  private readonly uBounds: LightStore['bounds'];
  private readonly uSpans: LightStore['spans'];
  private readonly uSources: LightStore['sources'];
  private readonly slotDist = new Float64Array(MAX_SOURCES);
  private readonly slotCount = new Int32Array(MAX_ROOMS);
  private readonly fireTo = new THREE.Color();
  private moodSet = false;
  rootsMood?: FloorMood;
  homeRoom?: { readonly room: number; readonly mood: FloorMood };
  private readonly uMood: LightStore['mood'];
  private readonly uFire: LightStore['fire'];
  /** Below this world y the world is in shade (the dungeon's floors); the surface and the sky keep their light. */
  private readonly uTop: LightStore['top'];
  private readonly uOn: LightStore['on'];
  /** The objects' share of the light (the graphics switch "Light on objects"): off, they keep the scene's fixed light. */
  private readonly uObjects: LightStore['objects'];
  private readonly uEven: LightStore['even'];
  private readonly uHole: LightStore['hole'];
  private readonly patched: LightStore['patched'];

  /** The Graphics page's brightness (an integer, -50 to +50): the ambient light times 1 + value / 100, and the torches' emission. */
  set brightness(value: number) {
    this.multiplier = brightnessMultiplier(value);
    this.sourceScale = lightSourceScale(this.multiplier);
  }

  /** Whether moving things (projections, the chest, pickups, loose cubes, the hands) take the rooms' light too. */
  get objects(): boolean { return this.uObjects.value > 0.5; }
  set objects(on: boolean) { this.uObjects.value = on ? 1 : 0; }

  get even(): boolean { return this.uEven.value > 0.5; }
  set even(on: boolean) { this.uEven.value = on ? 1 : 0; }
  setHole(x: number, z: number, size: number, top: number) { this.uHole.set(x, z, size, top); }

  constructor(top: number, store: LightStore = SHARED) {
    this.uBounds = store.bounds;
    this.uSpans = store.spans;
    this.uSources = store.sources;
    this.uMood = store.mood;
    this.uFire = store.fire;
    this.uTop = store.top;
    this.uOn = store.on;
    this.uObjects = store.objects;
    this.uEven = store.even;
    this.uHole = store.hole;
    this.patched = store.patched;
    this.uTop.value = top;
  }

  /** Registers a carved floor's rooms. Calling it again for a floor replaces them and their torches. */
  setFloor(floor: number, rooms: readonly LitRoom[]) {
    this.removeFloor(floor);
    this.rooms.push(...rooms);
  }

  removeFloor(floor: number) {
    const gone = new Set(this.rooms.filter(r => r.floor === floor).map(r => r.id));
    for (let i = this.rooms.length - 1; i >= 0; i--) if (gone.has(this.rooms[i]!.id)) this.rooms.splice(i, 1);
    for (let i = this.sources.length - 1; i >= 0; i--) if (gone.has(this.sources[i]!.room)) this.sources.splice(i, 1);
  }

  /** A torch in a room; its owner sets `energy` every frame. */
  addSource(room: number, x: number, y: number, z: number, weight = 1): LightSource {
    const s: LightSource = { room, x, y, z, weight, energy: 0 };
    this.sources.push(s);
    return s;
  }

  /** Takes a torch out of the light for good (its support is gone, issue #621): the next frame's uniforms do not have it. */
  removeSource(source: LightSource) {
    const i = this.sources.indexOf(source);
    if (i >= 0) this.sources.splice(i, 1);
  }

  /** How many torches the light holds (the tests read it). */
  get sourceCount(): number { return this.sources.length; }

  clear() { this.rooms.length = 0; this.sources.length = 0; }

  /** One frame: the rooms and torches nearest the eye go into the uniforms, with the mood of the floor it stands on. */
  update(x: number, y: number, z: number) {
    this.uOn.value = this.enabled && this.rooms.length ? 1 : 0;
    if (!this.uOn.value) return;
    // one room more than the shader holds: the first room left out sets where the held ones fade (roomWeight)
    const near = nearestRooms(this.rooms, x, y, z, this.near, MAX_ROOMS + 1);
    const out = near.length > MAX_ROOMS ? roomDistance(near.pop()!, x, y, z) : Infinity;
    for (let i = 0; i < MAX_ROOMS; i++) {
      const r = near[i];
      if (r) { this.uBounds[i]!.set(r.x0, r.z0, r.x1, r.z1); this.uSpans[i]!.set(r.y0, r.y1, roomWeight(roomDistance(r, x, y, z), out)); }
      else { this.uBounds[i]!.set(0, 0, 0, 0); this.uSpans[i]!.set(0, -1, 0); }
    }
    // the floor's mood eases in as the eye changes floor, so a stair never snaps the light
    const mood = near[0]?.centralTemple ? TEMPLE_MOOD : this.homeRoom && near[0]?.id === this.homeRoom.room ? this.homeRoom.mood : this.rootsMood && near[0]?.floor === 0 ? this.rootsMood : moodOf(near[0]?.floor ?? 0);
    const k = this.moodSet ? MOOD_EASE : 1;
    this.moodSet = true;
    this.uMood.x += (ambientAt(this.even ? EVEN_AMBIENT : mood.ambient, this.multiplier) - this.uMood.x) * k;
    this.uMood.y += (1 / (mood.reach * mood.reach) - this.uMood.y) * k;
    this.uMood.z += (mood.energy - this.uMood.z) * k;
    this.uFire.lerp(this.fireTo.set(pal(mood.fire)), k);
    // each held room's torches, nearest the eye first, into that room's own slots: an insertion, no allocation
    const d = this.slotDist, count = this.slotCount;
    count.fill(0);
    for (const s of this.sources) {
      if (s.energy <= 0) continue;
      let slot = -1;
      for (let i = 0; i < near.length; i++) if (near[i]!.id === s.room) { slot = i; break; }
      if (slot < 0) continue;
      const base = slot * SOURCES_PER_ROOM;
      const dist = (s.x - x) ** 2 + (s.y - y) ** 2 + (s.z - z) ** 2;
      const energy = s.energy * s.weight * this.sourceScale;
      if (!(energy > 0)) continue;
      let n = count[slot]!;
      if (n === SOURCES_PER_ROOM && dist >= d[base + n - 1]!) continue;
      let i = n < SOURCES_PER_ROOM ? n++ : n - 1;
      count[slot] = n;
      while (i > 0 && d[base + i - 1]! > dist) {
        d[base + i] = d[base + i - 1]!; this.uSources[base + i]!.copy(this.uSources[base + i - 1]!);
        i--;
      }
      d[base + i] = dist; this.uSources[base + i]!.set(s.x, s.y, s.z, energy);
    }
    for (let r = 0; r < MAX_ROOMS; r++) {
      for (let k = count[r]!; k < SOURCES_PER_ROOM; k++) this.uSources[r * SOURCES_PER_ROOM + k]!.w = 0;
    }
  }

  /**
   * The fire light at a point: the torches of the rooms the shader holds (the `near` set of the last `update`), each as its
   * energy over (1 + squared distance). A rough measure of how lit the spot already is, for the player's near light
   * (player-light.ts): it is 0 where no held room's fire reaches. Allocation-free.
   */
  firelight(x: number, y: number, z: number): number {
    let sum = 0;
    for (const s of this.sources) {
      const e = s.energy * s.weight * this.sourceScale;
      if (!(e > 0)) continue;
      let held = false;
      for (let i = 0; i < this.near.length; i++) if (this.near[i]!.id === s.room) { held = true; break; }
      if (!held) continue;
      const d2 = (s.x - x) ** 2 + (s.y - y) ** 2 + (s.z - z) ** 2;
      sum += e / (1 + d2);
    }
    return sum;
  }

  /** The uniforms every patched material shares: one set, refilled each frame by `update`. */
  private uniformsInto(shader: THREE.WebGLProgramParametersWithUniforms) {
    shader.uniforms.rlBounds = { value: this.uBounds };
    shader.uniforms.rlSpans = { value: this.uSpans };
    shader.uniforms.rlSources = { value: this.uSources };
    shader.uniforms.rlMood = { value: this.uMood };
    shader.uniforms.rlFire = { value: this.uFire };
    shader.uniforms.rlTop = this.uTop;
    shader.uniforms.rlOn = this.uOn;
    shader.uniforms.rlEven = this.uEven;
    shader.uniforms.rlHole = { value: this.uHole };
  }

  /**
   * Reuse the game's atlas, AO and fog. Composes with any earlier onBeforeCompile patch.
   * `baked`: the material carries the mesher's vertex colour (AO × face shade); the face shade is then replaced by the
   * continuous one of the bent normal, so the walls' corners and a cube's faces take the flame by the same rule.
   */
  attach(material: THREE.Material, baked = false) {
    // a material is patched once: again would declare the patch twice (the crack layers live across runs)
    if (this.patched.has(material)) return;
    this.patched.add(material);
    const previous = material.onBeforeCompile.bind(material);
    const priorKey = material.customProgramCacheKey();
    material.customProgramCacheKey = () => priorKey + '/room-light-3' + (baked ? 'b' : '');
    material.onBeforeCompile = (shader, renderer) => {
      previous(shader, renderer);
      this.uniformsInto(shader);
      shader.vertexShader = worldVarying(shader.vertexShader);
      shader.fragmentShader = ROOM_GLSL + shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>

        if (rlOn > 0.5 && rlEven > 0.5 && vRlWorld.y < rlTop) {
          #ifdef ROOM_LIGHT_BAKED
            diffuseColor.rgb *= mix(vec3(1.0), 1.0 / max(vColor.rgb, vec3(0.05)), ${EVEN_FLATTEN.toFixed(2)});
          #endif
          diffuseColor.rgb *= rlMood.x;
          vec2 rlIn = step(rlHole.xy - 0.02, vRlWorld.xz) * step(vRlWorld.xz, rlHole.xy + rlHole.z + 0.02);
          diffuseColor.rgb *= mix(1.0, exp(-0.6 * max(0.0, rlHole.w - vRlWorld.y)), rlIn.x * rlIn.y);
        } else if (rlOn > 0.5 && vRlWorld.y < rlTop) {
          vec3 rlFace = normalize(cross(dFdx(vRlWorld), dFdy(vRlWorld)));
          // first pass: the room that holds this fragment most (its box bends the normal); no local array, no dynamic index
          float best = 0.0;
          vec4 hb = vec4(0.0);
          vec2 hs = vec2(0.0, -1.0);
          for (int i = 0; i < ${MAX_ROOMS}; i++) {
            float m = rlMask(rlBounds[i], rlSpans[i].xy) * rlSpans[i].z;
            if (m > best) { best = m; hb = rlBounds[i]; hs = rlSpans[i].xy; }
          }
          vec3 bent = best > 0.0 ? rlBent(rlFace, hb, hs) : rlFace;
          vec3 albedo = diffuseColor.rgb;
          #ifdef ROOM_LIGHT_BAKED
            // swap the mesher's per-face shade for the continuous one, keeping its AO
            albedo *= mix(1.0, rlShade(bent) / rlShade(rlFace), best);
          #endif
          // second pass: only the torches of the rooms whose box reaches this fragment (one room, two in a doorway)
          float energy = 0.0;
          for (int i = 0; i < ${MAX_ROOMS}; i++) {
            float m = rlMask(rlBounds[i], rlSpans[i].xy) * rlSpans[i].z;
            if (m <= 0.0) continue;
            for (int k = 0; k < ${SOURCES_PER_ROOM}; k++) {
              vec4 src = rlSources[i * ${SOURCES_PER_ROOM} + k];
              if (src.w <= 0.0) break;
              energy += m * rlPool(src, bent);
            }
          }
          energy *= rlMood.z;
          diffuseColor.rgb = albedo * rlMood.x;
          diffuseColor.rgb += energy * (albedo * 2.3 + sqrt(albedo) * 0.54) * mix(rlFire, vec3(1.0), 0.13);
        }
      `);
      if (baked) shader.defines = { ...shader.defines, ROOM_LIGHT_BAKED: '' };
    };
  }

  /**
   * A lit object in the rooms (owner, 2026-12-06: "dynamic light on the cubes, no shadows"): a Lambert, Phong or Standard
   * material (projections, the chest, pickups, loose cubes, the hands) takes the room's shade and its torches' pools by
   * the same rule as the blocks, from its own smooth normal, in place of the scene's fixed light; its emissive stays.
   * `frame` maps the material's world into the dungeon's (the hands are drawn in their own scene at the origin).
   * Composes with earlier patches; the dynamic lights, attached after, add on top.
   */
  attachObject(material: THREE.Material, frame?: { value: THREE.Matrix4 }) {
    this.patched.add(material);
    const previous = material.onBeforeCompile.bind(material);
    const priorKey = material.customProgramCacheKey();
    material.customProgramCacheKey = () => priorKey + '/room-light-object-1' + (frame ? 'f' : '');
    material.onBeforeCompile = (shader, renderer) => {
      previous(shader, renderer);
      this.uniformsInto(shader);
      shader.uniforms.rlObjects = this.uObjects;
      if (frame) shader.uniforms.rlFrame = frame;
      shader.vertexShader = worldVarying(shader.vertexShader, !!frame);
      shader.fragmentShader = ROOM_GLSL + `
        uniform float rlObjects;
        ${frame ? 'uniform mat4 rlFrame;' : ''}
      ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
        if (rlOn > 0.5 && rlObjects > 0.5 && vRlWorld.y < rlTop) {
          vec3 rlN = inverseTransformDirection(normal, viewMatrix);
          ${frame ? 'rlN = normalize(mat3(rlFrame) * rlN);' : ''}
          float energy = 0.0;
          for (int i = 0; i < ${MAX_ROOMS} && rlEven < 0.5; i++) {
            float m = rlMask(rlBounds[i], rlSpans[i].xy) * rlSpans[i].z;
            if (m <= 0.0) continue;
            for (int k = 0; k < ${SOURCES_PER_ROOM}; k++) {
              vec4 src = rlSources[i * ${SOURCES_PER_ROOM} + k];
              if (src.w <= 0.0) break;
              energy += m * rlPool(src, rlN);
            }
          }
          energy *= rlMood.z;
          vec3 albedo = diffuseColor.rgb;
          outgoingLight = albedo * rlMood.x * mix(rlShade(rlN), 1.0, rlEven * ${EVEN_FLATTEN.toFixed(2)})
            + energy * (albedo * 2.3 + sqrt(albedo) * 0.54) * mix(rlFire, vec3(1.0), 0.13)
            + totalEmissiveRadiance;
        }
        #include <opaque_fragment>
      `);
    };
  }

  /**
   * Patches every lit object under `root` not patched yet (Lambert, Phong or Standard meshes; `userData.roomLight ===
   * false` opts out). Cheap enough to run every few frames: a traversal and a WeakSet lookup per mesh.
   */
  lightObjects(root: THREE.Object3D, frame?: { value: THREE.Matrix4 }, also?: (m: THREE.Material) => void) {
    root.traverse(o => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || o.userData.roomLight === false) return;
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of list) {
        if (!m || this.patched.has(m) || !litKind(m)) continue;
        this.patched.add(m);
        this.attachObject(m, frame);
        also?.(m);
        m.needsUpdate = true;
      }
    });
  }
}

/** A material whose shader computes `normal` and `totalEmissiveRadiance` (a lit one): the object patch can replace its light. */
function litKind(m: THREE.Material): boolean {
  const k = m as THREE.Material & { isMeshLambertMaterial?: boolean; isMeshPhongMaterial?: boolean; isMeshStandardMaterial?: boolean };
  return !!(k.isMeshLambertMaterial || k.isMeshPhongMaterial || k.isMeshStandardMaterial);
}

/** The world position of each fragment, instancing included; `framed`: mapped by `rlFrame` (the hands' scene). */
function worldVarying(vs: string, framed = false): string {
  return (framed ? 'uniform mat4 rlFrame;\n' : '') + 'varying vec3 vRlWorld;\n' + vs.replace('#include <begin_vertex>', `#include <begin_vertex>
    vec4 rlW = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      rlW = instanceMatrix * rlW;
    #endif
    vRlWorld = (${framed ? 'rlFrame * ' : ''}modelMatrix * rlW).xyz;`);
}

/** The room light's uniforms and functions, shared by the blocks' patch and the objects'. */
const ROOM_GLSL = `
        varying vec3 vRlWorld;
        uniform vec4 rlBounds[${MAX_ROOMS}];
        uniform vec3 rlSpans[${MAX_ROOMS}];
        uniform vec4 rlSources[${MAX_SOURCES}];
        uniform vec4 rlMood;
        uniform vec3 rlFire;
        uniform float rlTop;
        uniform float rlOn;
        uniform float rlEven;
        uniform vec4 rlHole;

        float rlMask(vec4 b, vec2 span) {
          if (span.y < span.x) return 0.0;
          vec2 fromWall = min(vRlWorld.xz - b.xy, b.zw - vRlWorld.xz);
          float fromFloor = min(vRlWorld.y - span.x + 0.05, span.y + 0.05 - vRlWorld.y);
          return smoothstep(-1.2, -0.04, min(min(fromWall.x, fromWall.y), fromFloor * 4.0));
        }

        void rlBend(inout vec3 m, vec3 n, vec3 s, float d) {
          if (dot(n, s) > 0.5) return;
          m += s * (1.0 - smoothstep(0.0, ${ROOM_BEND.toFixed(2)}, abs(d)));
        }

        // The face's own normal bent toward every nearby room surface: equal on both sides of a seam.
        vec3 rlBent(vec3 n, vec4 b, vec2 span) {
          vec3 p = vRlWorld, m = n;
          rlBend(m, n, vec3(1.0, 0.0, 0.0), p.x - b.x);
          rlBend(m, n, vec3(-1.0, 0.0, 0.0), b.z - p.x);
          rlBend(m, n, vec3(0.0, 0.0, 1.0), p.z - b.y);
          rlBend(m, n, vec3(0.0, 0.0, -1.0), b.w - p.z);
          rlBend(m, n, vec3(0.0, 1.0, 0.0), p.y - span.x);
          rlBend(m, n, vec3(0.0, -1.0, 0.0), span.y - p.y);
          return normalize(m);
        }

        float rlShade(vec3 n) {
          return 0.8 * n.x * n.x + 0.65 * n.z * n.z + (n.y > 0.0 ? 1.0 : 0.5) * n.y * n.y;
        }

        float rlPool(vec4 flame, vec3 normal) {
          vec3 ray = flame.xyz - vRlWorld;
          float d2 = max(dot(ray, ray), 0.01) * rlMood.y;
          if (d2 > 57.0) return 0.0;
          float incidence = max(0.0, dot(normal, normalize(ray)));
          // a broad indirect skirt gives way to the directional light on the nearest faces
          return flame.w * (0.25 + 1.35 * incidence) * (1.0 - smoothstep(13.0, 57.0, d2)) / (1.0 + 0.22 * d2);
        }
      `;

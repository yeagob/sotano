import * as THREE from 'three';
import { pal, type PalToken } from '../content/palette';
import { MATERIALS } from '../content/materials';
import type { AmbienceProp, PropKind } from '../content/floors/types';
import { ambienceOf } from '../content/floors';
import { elemKind, EL_NONE } from '../content/elements';
import { adornments, PROP_SIGHTS } from './adornments';
import { unit, type DressingRoom, type DressingWorld, type LampPlace } from './dressing-plan';

type Cell = readonly [number, number, number];

export interface PropPlace {
  readonly kind: PropKind;
  readonly x: number; readonly y: number; readonly z: number;
  readonly drop: number;
  readonly tones: readonly [PalToken, PalToken, PalToken];
  readonly supports: readonly Cell[];
  readonly face?: readonly [number, number];
}

export const MAX_PROPS = 24;
export const PROP_TRIANGLES = 1400;
export const PROP_HEADROOM = 3;
const LAMP_CLEAR = 1.5;
const DOOR_CLEAR = 2;
const HANGS: Record<PropKind, boolean> = { icicle: true, stalactite: true, root: true, chain: true, crystal: false, fern: false, grass: false, mushroom: false, vine: false, rubble: false };
const REACH: Record<PropKind, number> = { icicle: 1.4, stalactite: 1.6, root: 1.8, chain: 2.4, crystal: 0.7, fern: 0.45, grass: 0.7, mushroom: 0.5, vine: 3.4, rubble: 0.22 };
const TONES: Record<PropKind, readonly [PalToken, PalToken, PalToken]> = {
  icicle: ['el.water.body', 'el.water.surface', 'el.water.foam'],
  stalactite: ['mat.deepstone.dark', 'mat.deepstone.base', 'mat.deepstone.hi'],
  root: ['mat.root.dark', 'mat.root.base', 'mat.root.hi'],
  chain: ['iron.dark', 'iron.dark', 'iron.base'],
  crystal: ['ore.tin.dark', 'ore.tin.base', 'ore.tin.hi'],
  fern: ['mat.cavemoss.dark', 'mat.cavemoss.base', 'mat.cavemoss.hi'],
  grass: ['mat.cavemoss.dark', 'mat.cavemoss.base', 'mat.moss.base'],
  mushroom: ['limestone.dark', 'limestone.base', 'limestone.hi'],
  vine: ['mat.cavemoss.dark', 'mat.cavemoss.base', 'mat.cavemoss.hi'],
  rubble: ['mat.stone.dark', 'mat.stone.base', 'mat.stone.hi'],
};

export type PropRoom = DressingRoom & { readonly floor?: number; readonly ambience?: string };

export function planProps(room: PropRoom, w: DressingWorld, lamps: readonly LampPlace[] = []): PropPlace[] {
  const props = room.floor === undefined ? undefined : ambienceOf(room.floor, room.ambience)?.props;
  if (!props?.length) return [];
  const out: { at: PropPlace; order: number }[] = [];
  const { id, x0, y0, z0, w: W, d: D, height } = room;
  const isOpen = (c: number, r: number) => c >= 0 && r >= 0 && c < W && r < D && room.open[c + r * W] === 1;
  for (let r = 0; r < D; r++) for (let c = 0; c < W; c++) {
    if (!isOpen(c, r)) continue;
    const x = x0 + c, z = z0 + r;
    if (lamps.some(l => Math.hypot(l.x - x, l.z - z) < LAMP_CLEAR)) continue;
    props.forEach((prop, n) => {
      if (unit(id, x, z, n, 11) >= prop.share) return;
      const at = prop.kind === 'vine' ? climb(prop, c, r, x, z, y0, height, w, isOpen, unit(id, x, z, n, 12)) : HANGS[prop.kind] ? hang(prop, x, z, y0, height, w, unit(id, x, z, n, 12)) : grow(prop, c, r, x, z, y0, w, isOpen);
      if (at) out.push({ at, order: unit(id, x, z, n, 13) });
    });
  }
  return out.sort((a, b) => a.order - b.order).slice(0, MAX_PROPS).map(p => p.at);
}

function hang(prop: AmbienceProp, x: number, z: number, y0: number, height: number, w: DressingWorld, roll: number): PropPlace | null {
  let top = y0 + height - 1;
  while (top > y0 && w.solid(x, top, z)) top--;
  let floor = top;
  while (floor > y0 - 3 && !w.solid(x, floor - 1, z)) floor--;
  const free = top + 1 - floor - PROP_HEADROOM;
  if (free < 0.5 || !w.solid(x, top + 1, z)) return null;
  const drop = Math.min(free, REACH[prop.kind] * (0.45 + 0.55 * roll));
  return { kind: prop.kind, x: x + 0.5, y: top + 1, z: z + 0.5, drop, tones: prop.tones ?? TONES[prop.kind], supports: [[x, top + 1, z]] };
}

function fallen(w: DressingWorld, x: number, y: number, z: number): PropPlace['tones'] | undefined {
  const ramp = MATERIALS[w.get?.(x, y, z) ?? 0]?.ramp;
  return ramp && [ramp[1], ramp[2], ramp[3]];
}

function climb(prop: AmbienceProp, c: number, r: number, x: number, z: number, y0: number, height: number, w: DressingWorld, isOpen: (c: number, r: number) => boolean, roll: number): PropPlace | null {
  const face = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).find(([dc, dr]) => !isOpen(c + dc, r + dr));
  if (!face) return null;
  let top = y0 + height - 1;
  while (top > y0 && w.solid(x, top, z)) top--;
  const supports: Cell[] = [], [dc, dr] = face;
  for (let y = top; y > y0 && !w.solid(x, y, z) && w.solid(x + dc, y, z + dr); y--) supports.push([x + dc, y, z + dr]);
  const drop = Math.min(supports.length, REACH.vine * (0.5 + 0.5 * roll));
  if (drop < 1.5) return null;
  return { kind: prop.kind, x: x + 0.5 + dc * 0.5, y: top + 1, z: z + 0.5 + dr * 0.5, drop, tones: prop.tones ?? TONES.vine, supports: supports.slice(0, Math.ceil(drop)), face: [-dc, -dr] };
}

function grow(prop: AmbienceProp, c: number, r: number, x: number, z: number, y0: number, w: DressingWorld, isOpen: (c: number, r: number) => boolean): PropPlace | null {
  if (w.solid(x, y0, z) || !w.solid(x, y0 - 1, z) || elemKind(w.elemAt(x, y0, z)) !== EL_NONE) return null;
  const walls = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dc, dr]) => !isOpen(c + dc, r + dr) && w.solid(x + dc, y0, z + dr));
  if (!walls.length) return null;
  for (const [dc, dr] of walls) for (let n = -DOOR_CLEAR; n <= DOOR_CLEAR; n++) if (!w.solid(x + dc + n * Math.abs(dr), y0, z + dr + n * Math.abs(dc))) return null;
  const [dc, dr] = walls[0];
  return { kind: prop.kind, x: x + 0.5 + dc * 0.25, y: y0, z: z + 0.5 + dr * 0.25, drop: REACH[prop.kind], tones: prop.tones ?? (prop.kind === 'rubble' ? fallen(w, x + dc, y0 + 1, z + dr) : undefined) ?? TONES[prop.kind], supports: [[x, y0 - 1, z]] };
}

class Facets {
  readonly pos: number[] = [];
  readonly col: number[] = [];

  shard(x: number, y: number, z: number, radius: number, length: number, leanX: number, leanZ: number, tones: readonly [PalToken, PalToken, PalToken]) {
    const shoulder = y + length * 0.35;
    const ring = (h: number, k: number) => [0, 1, 2, 3].map(i => {
      const a = i * Math.PI / 2 + 0.6;
      return [x + leanX * k + Math.cos(a) * radius, h, z + leanZ * k + Math.sin(a) * radius];
    });
    const foot = ring(y, 0).map(([px, py, pz]) => [x + (px - x) * 0.7, py, z + (pz - z) * 0.7]);
    const waist = ring(shoulder, 0.35), tip = [x + leanX, y + length, z + leanZ];
    const shade = [tones[1], tones[0], tones[1], tones[2]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      this.tri(foot[i], foot[j], waist[j], shade[i]);
      this.tri(foot[i], waist[j], waist[i], shade[i]);
      this.tri(waist[i], waist[j], tip, shade[(i + 1) % 4]);
    }
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, tone: PalToken, side: PalToken) {
    const [a, b, c, e, f, g] = [x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2];
    const quad = (p: number[][], t: PalToken) => { this.tri(p[0], p[1], p[2], t); this.tri(p[0], p[2], p[3], t); };
    quad([[a, c, g], [b, c, g], [b, e, g], [a, e, g]], tone);
    quad([[b, c, f], [a, c, f], [a, e, f], [b, e, f]], tone);
    quad([[b, c, g], [b, c, f], [b, e, f], [b, e, g]], side);
    quad([[a, c, f], [a, c, g], [a, e, g], [a, e, f]], side);
  }

  tri(a: number[], b: number[], c: number[], tone: PalToken) {
    const k = new THREE.Color(pal(tone));
    for (const p of [a, b, c]) { this.pos.push(p[0], p[1], p[2]); this.col.push(k.r, k.g, k.b); }
  }
}

function grass(f: Facets, x: number, y: number, z: number, h: number, tones: PropPlace['tones'], seed: number) {
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + unit(seed, i) * 0.8, l = h * (0.6 + 0.4 * unit(seed, i, 2)), c = Math.cos(a), d = Math.sin(a), b = 0.055;
    const foot = [[x - d * b, y, z + c * b], [x + d * b, y, z - c * b]];
    const bend = [[x + c * l * 0.22 + d * b, y + l * 0.62, z + d * l * 0.22 - c * b], [x + c * l * 0.22 - d * b, y + l * 0.62, z + d * l * 0.22 + c * b]];
    f.tri(foot[0], foot[1], bend[0], tones[i % 2]);
    f.tri(foot[0], bend[0], bend[1], tones[i % 2]);
    f.tri(bend[1], bend[0], [x + c * l * 0.55, y + l * 0.95, z + d * l * 0.55], tones[i % 3 ? 1 : 2]);
  }
}

function mushroom(f: Facets, x: number, y: number, z: number, h: number, tones: PropPlace['tones']) {
  const ring = (q: number, v: number) => [0, 1, 2, 3, 4].map(i => [x + Math.cos(i * 1.2566) * q, y + v, z + Math.sin(i * 1.2566) * q]);
  const foot = ring(h * 0.2, 0), neck = ring(h * 0.14, h * 0.7), brim = ring(h * 0.6, h * 0.62);
  for (let i = 0; i < 5; i++) {
    const j = (i + 1) % 5;
    f.tri(foot[i], foot[j], neck[j], 'mat.palestone.dark');
    f.tri(foot[i], neck[j], neck[i], 'mat.palestone.dark');
    f.tri(brim[i], brim[j], [x, y + h, z], tones[i % 3]);
    f.tri(brim[j], brim[i], [x, y + h * 0.66, z], tones[0]);
  }
}

function chip(f: Facets, x: number, y: number, z: number, size: number, tones: PropPlace['tones'], seed: number) {
  const a = unit(seed, 1) * 3, ring = (q: number, v: number) => [0, 1, 2, 3].map(i => [x + Math.cos(a + i * 1.571) * q * (0.8 + 0.4 * unit(seed, i)), y + v, z + Math.sin(a + i * 1.571) * q]);
  const foot = ring(size, 0), top = ring(size * 0.6, size * 1.1);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    f.tri(foot[i], foot[j], top[j], tones[i % 2]);
    f.tri(foot[i], top[j], top[i], tones[i % 2]);
  }
  f.tri(top[0], top[1], top[2], tones[2]);
  f.tri(top[0], top[2], top[3], tones[2]);
}

function build(f: Facets, p: PropPlace) {
  const r = (n: number) => unit(Math.floor(p.x * 4), Math.floor(p.z * 4), n);
  const seed = Math.floor(p.x * 4) * 31 + Math.floor(p.z * 4) * 7;
  if (p.kind === 'grass') {
    for (let i = 0; i < 2; i++) grass(f, p.x + (r(i) - 0.5) * 0.4, p.y, p.z + (r(i + 4) - 0.5) * 0.4, p.drop * (0.6 + 0.4 * r(i + 8)), p.tones, seed + i);
    return;
  }
  if (p.kind === 'mushroom') {
    for (let i = 0; i < 3; i++) mushroom(f, p.x + (r(i) - 0.5) * 0.5, p.y, p.z + (r(i + 4) - 0.5) * 0.5, p.drop * (0.45 + 0.55 * r(i + 8)), p.tones);
    return;
  }
  if (p.kind === 'rubble') {
    for (let i = 0; i < 4; i++) chip(f, p.x + (r(i) - 0.5) * 0.5, p.y, p.z + (r(i + 4) - 0.5) * 0.5, p.drop * (0.4 + 0.6 * r(i + 8)), p.tones, seed + i);
    return;
  }
  if (p.kind === 'vine') {
    const [nx, nz] = p.face!, leaves = Math.round(p.drop * 7);
    for (let i = 0; i < leaves; i++) {
      const v = p.y - (i + 0.5) / 7, u = Math.sin(i * 0.5 + seed) * 0.16 + (unit(seed, i) - 0.5) * 0.5 * (1 - i / leaves * 0.7), q = 0.1 + 0.07 * unit(seed, i, 2), d = 0.04 + 0.08 * unit(seed, i, 3);
      const at = (a: number, y: number, n: number) => [p.x + Math.abs(nz) * a + nx * n, y, p.z + Math.abs(nx) * a + nz * n];
      const leaf = [at(u, Math.min(p.y, v + q), 0.02), at(u + q * 0.8, v, d), at(u, v - q * 1.2, d + 0.05), at(u - q * 0.8, v, d)];
      f.tri(leaf[0], leaf[1], leaf[2], p.tones[i % 3]);
      f.tri(leaf[0], leaf[2], leaf[3], p.tones[i % 3]);
    }
    return;
  }
  if (p.kind === 'icicle' || p.kind === 'stalactite') {
    const wide = p.kind === 'icicle' ? 0.11 : 0.2;
    f.shard(p.x, p.y, p.z, wide, -p.drop, 0, 0, p.tones);
    for (let i = 0; i < 2; i++) f.shard(p.x + (r(i) - 0.5) * 0.6, p.y, p.z + (r(i + 4) - 0.5) * 0.6, wide * 0.7, -p.drop * (0.35 + 0.3 * r(i + 8)), 0, 0, p.tones);
    return;
  }
  if (p.kind === 'crystal') {
    f.shard(p.x, p.y, p.z, 0.14, p.drop, (r(1) - 0.5) * 0.2, (r(2) - 0.5) * 0.2, p.tones);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + r(3) * 2;
      f.shard(p.x + Math.cos(a) * 0.16, p.y, p.z + Math.sin(a) * 0.16, 0.08, p.drop * (0.4 + 0.3 * r(i + 5)), Math.cos(a) * 0.14, Math.sin(a) * 0.14, p.tones);
    }
    return;
  }
  if (p.kind === 'fern') {
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + r(1);
      f.shard(p.x, p.y, p.z, 0.05, p.drop * (0.7 + 0.3 * r(i + 2)), Math.cos(a) * 0.26, Math.sin(a) * 0.26, p.tones);
    }
    return;
  }
  if (p.kind === 'chain') {
    for (let y = 0, i = 0; y + 0.2 <= p.drop; y += 0.2, i++) f.box(p.x, p.y - y - 0.2, p.z, i % 2 ? 0.04 : 0.12, 0.18, i % 2 ? 0.12 : 0.04, p.tones[2], p.tones[0]);
    return;
  }
  let x = p.x, z = p.z;
  for (let y = 0, i = 0; y + 0.3 <= p.drop; y += 0.3, i++) {
    const thick = 0.18 * (1 - y / (p.drop + 0.3)) + 0.04;
    f.box(x, p.y - y - 0.3, z, thick, 0.32, thick, p.tones[i % 2 ? 1 : 2], p.tones[0]);
    x += (r(i) - 0.5) * 0.14; z += (r(i + 20) - 0.5) * 0.14;
  }
}

const FALL_CHECK = 0.2;

export interface PropBox { readonly x0: number; readonly y0: number; readonly z0: number; readonly w: number; readonly d: number; readonly height: number }
interface Part { readonly supports: readonly Cell[]; readonly from: number; readonly to: number }

export function planted(places: readonly PropPlace[]): { geometry: THREE.BufferGeometry; parts: Part[] } {
  const facets = new Facets(), parts: Part[] = [];
  for (const p of places) {
    const from = facets.pos.length / 3;
    build(facets, p);
    if (facets.pos.length / 9 > PROP_TRIANGLES) {
      facets.pos.length = facets.col.length = from * 3;
      break;
    }
    parts.push({ supports: p.supports, from, to: facets.pos.length / 3 });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(facets.pos, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(facets.col, 3));
  return { geometry, parts };
}

export class AmbienceProps {
  readonly mesh: THREE.Mesh;
  private readonly parts: Part[];
  private wait = 0;
  readonly triangles: number;
  distance = 0;

  constructor(private readonly room: PropBox, geometry: THREE.BufferGeometry, parts: readonly Part[], private readonly world: DressingWorld, material: THREE.Material) {
    this.parts = [...parts];
    this.mesh = new THREE.Mesh(geometry, material);
    this.triangles = (geometry.index ?? geometry.getAttribute('position')).count / 3;
    this.mesh.onBeforeRender = () => adornments.prop(this.triangles);
  }

  private away(p: { x: number; y: number; z: number }): number {
    const { x0, y0, z0, w, d, height } = this.room, past = (v: number, a: number, b: number) => Math.max(a - v, 0, v - b);
    return Math.hypot(past(p.x, x0, x0 + w), past(p.y, y0, y0 + height), past(p.z, z0, z0 + d));
  }

  update(dt: number, eye?: { x: number; y: number; z: number }, detail = 0) {
    this.distance = eye ? this.away(eye) : 0;
    this.mesh.visible = this.distance < PROP_SIGHTS[detail]!;
    this.wait -= dt;
    if (this.wait > 0 || !this.mesh.visible) return;
    this.wait = FALL_CHECK;
    const pos = this.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const { supports, from, to } = this.parts[i];
      if (supports.every(([x, y, z]) => this.world.solid(x, y, z))) continue;
      for (let v = from; v < to; v++) pos.setXYZ(v, ...supports[0]);
      pos.needsUpdate = true;
      this.parts.splice(i, 1);
    }
  }
}

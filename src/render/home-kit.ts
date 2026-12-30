import * as THREE from 'three';
import { EL_NONE, elemKind } from '../content/elements';
import { MAT } from '../content/materials';
import { pal, type PalToken } from '../content/palette';
import { solidMaterial } from './room-dressing';
import type { BlockCell, DressingRoom, DressingWorld, WallSide } from './dressing-plan';
import type { RoomLight } from './room-light';

const HOME_SHADE: readonly number[] = [0.82, 0.82, 1, 0.56, 0.7, 0.7];

export type Pen = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tok: PalToken, lit?: boolean) => void;
export type Prop = (p: Pen) => void;

export interface Keepout {
  readonly side: WallSide;
  readonly u0: number; readonly u1: number;
  readonly v0: number; readonly v1: number;
  readonly plane?: number;
}

interface Piece {
  readonly need: readonly BlockCell[];
  readonly clear: readonly BlockCell[];
  readonly dry: readonly BlockCell[];
  readonly bare: readonly BlockCell[];
  readonly from: number; readonly to: number;
  readonly litFrom: number; readonly litTo: number;
  shown: boolean;
}

export interface KitOptions {
  readonly covers?: (material: number) => boolean;
  readonly worn?: ReadonlyMap<number, number>;
  readonly material?: () => THREE.MeshBasicMaterial;
}

const EARTHEN: readonly number[] = [MAT.loam, MAT.rootbark];

class Skin {
  readonly pos: number[] = [];
  readonly col: number[] = [];
  readonly idx: number[] = [];
  readonly anchor: number[] = [];

  box(a: readonly [number, number, number], b: readonly [number, number, number], tok: PalToken, lit: boolean, only = -1) {
    const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]);
    const y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]);
    const z0 = Math.min(a[2], b[2]), z1 = Math.max(a[2], b[2]);
    const c = new THREE.Color(pal(tok));
    const quads: number[][] = [
      [x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1],
      [x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0],
      [x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0],
      [x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1],
      [x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1],
      [x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0],
    ];
    for (const [f, q] of quads.entries()) {
      if (only >= 0 && f !== only) continue;
      const s = lit ? 1 : HOME_SHADE[f]!, n = this.pos.length / 3;
      this.pos.push(...q);
      for (let i = 0; i < 4; i++) this.col.push(c.r * s, c.g * s, c.b * s);
      this.idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
  }
}

export interface HomeFire { readonly mesh?: THREE.Mesh; readonly x: number; readonly y: number; readonly z: number; readonly weight: number; readonly need: BlockCell }

export type HomePieces = Pick<RoomKit, 'wall' | 'floor' | 'hang' | 'fire'>;
export const NO_PIECES: HomePieces = { wall: () => false, floor: () => false, hang: () => false, fire: () => {} };

export class RoomKit {
  private readonly solid = new Skin();
  private readonly glow = new Skin();
  private readonly pieces: Piece[] = [];
  private meshes: { solid?: THREE.Mesh; glow?: THREE.Mesh } = {};
  readonly fires: HomeFire[] = [];
  skipped = 0;
  readonly missed: string[] = [];
  private readonly taken: Keepout[] = [];

  constructor(readonly room: DressingRoom, private readonly world: DressingWorld, private readonly keepouts: readonly Keepout[], private readonly marks: readonly Keepout[] = keepouts, private readonly options: KitOptions = {}) {}

  built = 0;

  get placed(): number { return this.pieces.length - this.built; }

  private put(need: BlockCell[], clear: BlockCell[], dry: BlockCell[], at: (x: number, y: number, z: number) => [number, number, number], prop: Prop, bare: BlockCell[] = [], only = -1): boolean {
    if (!this.holds(need, clear, dry, bare)) { this.skipped++; return false; }
    const from = this.solid.idx.length, litFrom = this.glow.idx.length;
    const origin = at(0, 0, 0);
    prop((x0, y0, z0, x1, y1, z1, tok, lit = false) => (lit ? this.glow : this.solid).box(at(x0, y0, z0), at(x1, y1, z1), tok, lit, only));
    if (this.options.material) for (const skin of [this.solid, this.glow]) while (skin.anchor.length < skin.pos.length) skin.anchor.push(...origin);
    this.pieces.push({ need, clear, dry, bare, from, to: this.solid.idx.length, litFrom, litTo: this.glow.idx.length, shown: true });
    return true;
  }

  private holds(need: readonly BlockCell[], clear: readonly BlockCell[], dry: readonly BlockCell[], bare: readonly BlockCell[]): boolean {
    const w = this.world, { covers, worn } = this.options;
    const whole = (c: BlockCell) => {
      if (!covers) return (!w.get || EARTHEN.includes(w.get(c.x, c.y, c.z))) && (w.untouched?.(c.x, c.y, c.z) ?? true) && !(w.idx && w.damaged?.has(w.idx(c.x, c.y, c.z)));
      if (w.get && !covers(w.get(c.x, c.y, c.z))) return false;
      const i = w.idx?.(c.x, c.y, c.z), left = i === undefined ? undefined : w.damaged?.get(i);
      return left === undefined || left >= (worn?.get(i!) ?? Infinity);
    };
    return bare.every(whole)
      && need.every(c => w.solid(c.x, c.y, c.z)) && clear.every(c => !w.solid(c.x, c.y, c.z))
      && dry.every(c => elemKind(w.elemAt(c.x, c.y, c.z)) === EL_NONE);
  }

  wall(side: WallSide, u: number, v: number, w: number, h: number, prop: Prop, plane?: number): boolean {
    const { x0, y0, z0, w: W, d: D } = this.room;
    const e = 0.02;
    if (this.keepouts.some(k => k.side === side && k.plane === plane && u - w / 2 < k.u1 - e && u + w / 2 > k.u0 + e && v < k.v1 - e && v + h > k.v0 + e)) {
      this.skipped++;
      if (w > 1.01) this.missed.push(`${side} ${u} ${v}`);
      return false;
    }
    const p = plane ?? (side === 'x+' ? W : side === 'z+' ? D : 0);
    const inward = side === 'x-' || side === 'z-' ? 1 : -1;
    const alongX = side === 'z-' || side === 'z+';
    const back = inward > 0 ? p - 1 : p, front = inward > 0 ? p : p - 1;
    const need: BlockCell[] = [], clear: BlockCell[] = [];
    for (let i = Math.floor(u - w / 2 + e); i <= Math.floor(u + w / 2 - e); i++) for (let j = Math.floor(v + e); j <= Math.floor(v + h - e); j++) {
      need.push(alongX ? { x: x0 + i, y: y0 + j, z: z0 + back } : { x: x0 + back, y: y0 + j, z: z0 + i });
      clear.push(alongX ? { x: x0 + i, y: y0 + j, z: z0 + front } : { x: x0 + front, y: y0 + j, z: z0 + i });
    }
    const placed = this.put(need, clear, v < 0.5 ? clear.filter(c => c.y === y0) : [],
      alongX ? (x, y, z) => [x0 + u + x, y0 + v + y, z0 + p + inward * z] : (x, y, z) => [x0 + p + inward * z, y0 + v + y, z0 + u + x], prop);
    if (placed && plane === undefined) this.taken.push({ side, u0: u - w / 2, u1: u + w / 2, v0: v, v1: v + h });
    if (!placed && w > 1.01) this.missed.push(`${side} ${u} ${v}`);
    return placed;
  }

  private trim(need: BlockCell[], clear: BlockCell[], earthen: boolean, at: (x: number, y: number, z: number) => [number, number, number], prop: Prop, only = -1) {
    const missed = this.skipped;
    if (this.put(need, clear, [], at, prop, earthen ? need : [], only)) this.built++;
    this.skipped = missed;
  }

  fits(side: WallSide, u: number, v: number, w: number, h: number): boolean {
    const e = 0.02;
    return !this.marks.some(m => m.side === side && m.plane === undefined && u - w / 2 < m.u1 - e && u + w / 2 > m.u0 + e && v < m.v1 - e && v + h > m.v0 + e);
  }

  clad(side: WallSide, u: number, v: number, w: number, h: number, depth: number, prop: Prop, earthen = false) {
    if (depth > 0.019 && !this.fits(side, u, v, w, h)) return;
    const { x0, y0, z0, w: W, d: D } = this.room, e = 0.03;
    const alongX = side === 'z-' || side === 'z+', inward = side === 'x-' || side === 'z-' ? 1 : -1;
    const p = side === 'x+' ? W : side === 'z+' ? D : 0, back = inward > 0 ? p - 1 : p, front = back + inward;
    const need: BlockCell[] = [], clear: BlockCell[] = [], end = (alongX ? W : D) - 1;
    const i0 = Math.max(0, Math.floor(u - w / 2 + e)), i1 = Math.min(end, Math.floor(u + w / 2 - e));
    for (let i = i0; i <= i1; i++) for (let j = Math.floor(v + e); j <= Math.floor(v + h - e); j++) {
      need.push(alongX ? { x: x0 + i, y: y0 + j, z: z0 + back } : { x: x0 + back, y: y0 + j, z: z0 + i });
      clear.push(alongX ? { x: x0 + i, y: y0 + j, z: z0 + front } : { x: x0 + front, y: y0 + j, z: z0 + i });
    }
    this.trim(need, clear, earthen, alongX ? (x, y, z) => [x0 + u + x, y0 + v + y, z0 + p + inward * z] : (x, y, z) => [x0 + p + inward * z, y0 + v + y, z0 + u + x], prop, depth > 0.019 ? -1 : side === 'x-' ? 0 : side === 'x+' ? 1 : side === 'z-' ? 4 : 5);
  }

  tile(col: number, row: number, prop: Prop, lift = 0) {
    const { x0, z0 } = this.room, x = x0 + col, y = this.room.y0 + lift, z = z0 + row;
    this.trim([{ x, y: y - 1, z }], [{ x, y, z }], true, (a, b, c) => [x + 0.5 + a, y + b, z + 0.5 + c], prop, 2);
  }

  outline(row: number, prop: Prop) {
    const { w, d, open } = this.room;
    this.risers(row, prop, (c, r) => c < 0 || r < 0 || c >= w || r >= d || open[c + r * w] !== 1);
  }

  beam(col: number, row: number, prop: Prop, earthen = false) {
    const { x0, y0, z0 } = this.room, h = this.ceilingOf(col, row), x = x0 + col, z = z0 + row;
    this.trim([{ x, y: y0 + h, z }], [{ x, y: y0 + h - 1, z }], earthen, (a, b, c) => [x + 0.5 + a, y0 + h + b, z + 0.5 + c], prop, earthen ? 3 : -1);
  }

  pillars(row: number, prop: Prop) {
    const { w, d, open } = this.room;
    this.risers(row, prop, (c, r) => c >= 0 && r >= 0 && c < w && r < d && open[c + r * w] === 1);
  }

  steps(prop: (p: Pen) => void) {
    const { w, d, height } = this.room;
    for (let j = 3; j < height; j++) this.risers(j, prop, (c, r) => c >= 0 && r >= 0 && c < w && r < d && this.ceilingOf(c, r) <= j);
  }

  flanks(prop: (p: Pen) => void) {
    for (let j = -1; j >= -3; j--) this.risers(j, prop, () => true);
  }

  private risers(j: number, prop: (p: Pen) => void, backs: (c: number, r: number) => boolean) {
    const { x0, y0, z0, w, d } = this.room, y = y0 + j;
    for (let c = 0; c < w; c++) for (let r = 0; r < d; r++) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      if (!backs(c + dx, r + dz)) continue;
      const x = x0 + c, z = z0 + r;
      this.trim([{ x: x + dx, y, z: z + dz }], [{ x, y, z }], true, (a, b, n) => dx ? [x + (dx > 0 ? 1 - n : n), y + b, z + 0.5 + a] : [x + 0.5 + a, y + b, z + (dz > 0 ? 1 - n : n)], prop, dx ? (dx > 0 ? 1 : 0) : dz > 0 ? 5 : 4);
    }
  }

  grounded(side: WallSide, i: number): boolean {
    const { x0, y0, z0, w: W, d: D } = this.room;
    return side === 'z-' || side === 'z+' ? this.world.solid(x0 + i, y0 - 1, side === 'z-' ? z0 : z0 + D - 1)
      : this.world.solid(side === 'x-' ? x0 : x0 + W - 1, y0 - 1, z0 + i);
  }

  spare(side: WallSide, u0: number, u1: number, v0: number, v1: number): boolean {
    return !this.taken.some(k => k.side === side && u0 < k.u1 && u1 > k.u0 && v0 < k.v1 && v1 > k.v0);
  }

  floor(x: number, z: number, w: number, d: number, prop: Prop, turn = 0, lift = 0): boolean {
    const { x0, y0, z0 } = this.room, e = 0.02;
    const need: BlockCell[] = [], clear: BlockCell[] = [];
    for (let i = Math.floor(x - w / 2 + e); i <= Math.floor(x + w / 2 - e); i++) for (let k = Math.floor(z - d / 2 + e); k <= Math.floor(z + d / 2 - e); k++) {
      need.push({ x: x0 + i, y: y0 + lift - 1, z: z0 + k });
      clear.push({ x: x0 + i, y: y0 + lift, z: z0 + k });
    }
    const c = [1, 0, -1, 0][turn]!, s = [0, 1, 0, -1][turn]!;
    return this.put(need, clear, [...clear, ...need], (px, py, pz) => [x0 + x + px * c + pz * s, y0 + lift + py, z0 + z - px * s + pz * c], prop);
  }

  doorway(side: WallSide, u: number, prop: Prop): boolean {
    const { x0, y0, z0, w: W, d: D } = this.room;
    const p = side === 'x+' ? W : side === 'z+' ? D : 0, inward = side === 'x-' || side === 'z-' ? 1 : -1;
    const alongX = side === 'z-' || side === 'z+', back = inward > 0 ? p - 1 : p;
    const cell = (i: number, j: number): BlockCell => alongX ? { x: x0 + i, y: y0 + j, z: z0 + back } : { x: x0 + back, y: y0 + j, z: z0 + i };
    const c = Math.floor(u);
    return this.put([cell(c, 3), cell(c - 2, 1), cell(c + 2, 1)], [], [],
      alongX ? (x, y, z) => [x0 + u + x, y0 + y, z0 + p + inward * z] : (x, y, z) => [x0 + p + inward * z, y0 + y, z0 + u + x], prop);
  }

  lamp(col: number, row: number, drop: number, weight: number) {
    const { x0, y0, z0 } = this.room, h = this.ceilingOf(col, row);
    this.fires.push({ x: x0 + col + 0.5, y: y0 + h - drop, z: z0 + row + 0.5, weight, need: { x: x0 + col, y: y0 + h, z: z0 + row } });
  }

  ceilingOf(col: number, row: number): number {
    const { x0, y0, z0, height } = this.room;
    for (let h = 3; h <= height; h++) if (this.world.solid(x0 + col, y0 + h, z0 + row)) return h;
    return height;
  }

  hang(col: number, row: number, prop: (p: Pen, top: number) => void, drop = 0): boolean {
    const { x0, y0, z0 } = this.room, h = this.ceilingOf(col, row);
    const clear: BlockCell[] = [];
    for (let j = 1; j <= Math.max(1, Math.ceil(drop)); j++) clear.push({ x: x0 + col, y: y0 + h - j, z: z0 + row });
    return this.put([{ x: x0 + col, y: y0 + h, z: z0 + row }], clear, [], (x, y, z) => [x0 + col + 0.5 + x, y0 + h + y, z0 + row + 0.5 + z], p => prop(p, h));
  }

  fire(side: WallSide, u: number, v: number, depth: number, size: number, weight: number) {
    const { x0, y0, z0, w: W, d: D } = this.room;
    const alongX = side === 'z-' || side === 'z+';
    const p = side === 'x+' ? W : side === 'z+' ? D : 0, inward = side === 'x-' || side === 'z-' ? 1 : -1;
    const x = x0 + (alongX ? u : p + inward * depth), z = z0 + (alongX ? p + inward * depth : u), y = y0 + v;
    const skin = new Skin();
    const s = size / 16;
    const b = (a: number, c: number, e: number, f: number, g: number, h: number, tok: PalToken) => skin.box([a * s, c * s, e * s], [f * s, g * s, h * s], tok, true);
    b(-5, 0, -2, 5, 2, 2, 'light.ember');
    b(-4, 2, -1.5, -1, 5, 1.5, 'light.ember');
    b(0, 2, -1.6, 4, 6, 1.6, 'light.ember');
    b(-2, 2, -1.8, 2, 7, 1.8, 'light.hot');
    b(-1, 7, -1, 1, 9.5, 1, 'light.ember');
    b(-1.2, 0.5, -2.2, 1.2, 4, 2.2, 'light.core');
    b(2, 6, -0.7, 3, 8, 0.7, 'light.ember');
    const mesh = new THREE.Mesh(geometry(skin), solidMaterial());
    mesh.position.set(x, y, z);
    const back = inward > 0 ? p - 1 : p;
    this.fires.push({ mesh, x: x + (alongX ? 0 : inward * 0.45), y: y + 0.35, z: z + (alongX ? inward * 0.45 : 0), weight,
      need: alongX ? { x: Math.floor(x), y: Math.floor(y), z: z0 + back } : { x: x0 + back, y: Math.floor(y), z: Math.floor(z) } });
  }

  build(parent: THREE.Object3D, light?: RoomLight) {
    const material = this.options.material ?? solidMaterial;
    if (this.solid.idx.length) {
      const m = material();
      light?.attach(m);
      this.meshes.solid = new THREE.Mesh(geometry(this.solid), m);
      parent.add(this.meshes.solid);
    }
    if (this.glow.idx.length) {
      this.meshes.glow = new THREE.Mesh(geometry(this.glow), material());
      parent.add(this.meshes.glow);
    }
    for (const f of this.fires) if (f.mesh) parent.add(f.mesh);
  }

  refresh() {
    let changed = false;
    for (const p of this.pieces) {
      const shown = this.holds(p.need, p.clear, p.dry, p.bare);
      if (shown !== p.shown) { p.shown = shown; changed = true; }
    }
    if (!changed) return;
    this.meshes.solid?.geometry.setIndex(this.pieces.flatMap(p => p.shown ? this.solid.idx.slice(p.from, p.to) : []));
    this.meshes.glow?.geometry.setIndex(this.pieces.flatMap(p => p.shown ? this.glow.idx.slice(p.litFrom, p.litTo) : []));
  }

  supported(c: BlockCell): boolean { return this.world.solid(c.x, c.y, c.z); }

  get triangles(): number { return (this.solid.idx.length + this.glow.idx.length) / 3; }
}

function geometry(s: Skin): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(s.col, 3));
  if (s.anchor.length) g.setAttribute('homeAnchor', new THREE.Float32BufferAttribute(s.anchor, 3));
  g.setIndex(s.idx);
  return g;
}

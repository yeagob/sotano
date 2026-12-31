import * as THREE from 'three';
import { ambienceOf } from '../content/floors';
import { MAT } from '../content/materials';
import { frameTile } from '../content/tile-variants';
import { tileFor, tileUV } from '../content/tiles';
import { FACES } from '../world/mesher';
import type { DoorSpec } from '../world/floor';
import type { DressingRoom, DressingWorld } from './dressing-plan';

type Cell = readonly [number, number, number];
export interface CarvedPart { readonly supports: readonly Cell[]; readonly from: number; readonly to: number }
export type CarvedRoom = DressingRoom & { readonly floor?: number; readonly ambience?: string };
export type CarvedDoor = Pick<DoorSpec, 'axis' | 'x0' | 'x1' | 'y0' | 'y1' | 'z0' | 'z1' | 'rooms'>;

export const MAX_CARVED_TRIANGLES = 1600;
const DEPTH = 2 / 16, PROUD = 3 / 16, JAMB = 4 / 16, SHAFT = 4 / 16, WIDE = 6 / 16, BAND = 6 / 16, COLLAR = 2 / 16;
const STEPS = [[0, 2 / 16, 13 / 16], [2 / 16, 4 / 16, 9 / 16], [4 / 16, 8 / 16, 5 / 16], [8 / 16, 14 / 16, 2 / 16]] as const;
const INSET = 2 / 16, MIN_SHAFT = 4;
const UP = 2, DOWN = 3;
const EDGE = 1e-6;

function cuts(a: number, b: number): [number, number][] {
  const out: [number, number][] = [];
  for (let p = a; p < b - EDGE;) {
    const q = Math.min(b, Math.floor(p + EDGE) + 1);
    out.push([p, q]);
    p = q;
  }
  return out;
}

export class Carving {
  readonly pos: number[] = [];
  readonly uv: number[] = [];
  readonly col: number[] = [];
  readonly parts: CarvedPart[] = [];

  box(lo: Cell, hi: Cell, tile: number, hidden: readonly number[], supports: readonly Cell[]) {
    const from = this.pos.length / 3;
    FACES.forEach((F, f) => {
      if (hidden.includes(f)) return;
      const n = F.n.findIndex(v => v !== 0), [a, b] = [0, 1, 2].filter(i => i !== n);
      for (const [a0, a1] of cuts(lo[a], hi[a])) for (const [b0, b1] of cuts(lo[b], hi[b])) {
        const corners = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => {
          const p = [0, 0, 0];
          p[n] = F.n[n] > 0 ? hi[n] : lo[n];
          for (const [axis, l, h] of [[a, a0, a1], [b, b0, b1]] as const) p[axis] = F.base[axis] + i * F.u[axis] + j * F.v[axis] ? h : l;
          const local = (dir: Cell) => {
            const axis = dir.findIndex(v => v !== 0), base = Math.floor((axis === a ? a0 : b0) + EDGE);
            return dir[axis] > 0 ? p[axis] - base : 1 - (p[axis] - base);
          };
          const [u0, v0] = tileUV(tile, 0, 0), [u1, v1] = tileUV(tile, 1, 1);
          return { p, uv: [u0 + (u1 - u0) * local(F.u), v0 + (v1 - v0) * local(F.v)] };
        });
        for (const i of [0, 1, 2, 0, 2, 3]) {
          this.pos.push(...corners[i].p);
          this.uv.push(...corners[i].uv);
          this.col.push(F.shade, F.shade, F.shade);
        }
      }
    });
    this.parts.push({ supports, from, to: this.pos.length / 3 });
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    return g;
  }
}

interface Wall { readonly x: number; readonly z: number; readonly dx: number; readonly dz: number }
const back = (w: Wall) => (w.dx > 0 ? 1 : w.dx < 0 ? 0 : w.dz > 0 ? 5 : 4);
const along = (w: Wall, u: number): readonly [number, number] => [w.x + (w.dx ? 0 : u), w.z + (w.dz ? 0 : u)];

function slab(c: Carving, w: Wall, u: readonly [number, number], y: readonly [number, number], n: readonly [number, number], tile: number, hidden: readonly number[], supports: readonly Cell[]) {
  const [ax, az] = along(w, u[0]), [bx, bz] = along(w, u[1]);
  const xs = [ax + w.dx * n[0], bx + w.dx * n[1]], zs = [az + w.dz * n[0], bz + w.dz * n[1]];
  c.box([Math.min(...xs), y[0], Math.min(...zs)], [Math.max(...xs), y[1], Math.max(...zs)], tile, hidden, supports);
}

function arch(c: Carving, room: CarvedRoom, d: CarvedDoor, w: DressingWorld) {
  const { y0: y } = d, floor = room.floor ?? 0, x = d.axis === 'x';
  const near = x ? d.x1 < room.x0 : d.z1 < room.z0, sign = near ? 1 : -1;
  const wall: Wall = x
    ? { x: near ? room.x0 : room.x0 + room.w, z: d.z0, dx: sign, dz: 0 }
    : { x: d.x0, z: near ? room.z0 : room.z0 + room.d, dx: 0, dz: sign };
  const wide = x ? d.z1 - d.z0 + 1 : d.x1 - d.x0 + 1, top = d.y1 + 1;
  const behind = (u: number, v: number): Cell => {
    const [px, pz] = along(wall, u);
    return [px - (wall.dx > 0 ? 1 : 0), v, pz - (wall.dz > 0 ? 1 : 0)];
  };
  const clear = (u: number, v: number) => {
    const [bx, by, bz] = behind(u, v);
    return w.solid(bx, by, bz) && !w.solid(bx + wall.dx, by, bz + wall.dz);
  };
  const heights = [...Array(top - y).keys()].map(i => y + i);
  if (![-1, wide].every(u => heights.every(v => clear(u, v))) || ![...Array(wide).keys()].every(u => clear(u, top))) return;
  const stone = (cell: Cell) => { const m = w.get?.(...cell) ?? MAT.frame, k = frameTile(m, floor); return k < 0 ? tileFor(m, 2) : k; };
  for (const right of [false, true]) {
    const cell = right ? wide : -1, edge = right ? wide : 0, out = right ? 1 : -1;
    const span = (a: number, b: number): [number, number] => right ? [edge + a, edge + b] : [edge - b, edge - a];
    for (const v of heights) {
      const support = [behind(cell, v)], tile = stone(behind(cell, v));
      const foot = v === y ? BAND : 0, head = v === top - 1 ? COLLAR * 2 : 0;
      if (foot) slab(c, wall, span(0, JAMB + COLLAR / 2), [v, v + foot], [0, PROUD], tile, [back(wall), DOWN], support);
      slab(c, wall, span(0, JAMB), [v + foot, v + 1 - head], [0, DEPTH], tile, [back(wall), DOWN, UP], support);
      if (head) slab(c, wall, span(0, JAMB + COLLAR / 2), [v + 1 - head, v + 1], [0, PROUD], tile, [back(wall)], support);
    }
    const lintel = right ? wide - 1 : 0;
    for (const [at, end, deep] of STEPS) {
      const u: [number, number] = right ? [wide - end, wide - at] : [at, end];
      slab(c, wall, u, [top - deep, top], [-INSET, DEPTH], stone(behind(lintel, top)), [UP, out > 0 ? (x ? 4 : 0) : (x ? 5 : 1)], [behind(lintel, top)]);
    }
  }
  for (let u = 0; u < wide; u++) slab(c, wall, [u - (u ? 0 : JAMB), u + 1 + (u === wide - 1 ? JAMB : 0)], [top, top + JAMB], [0, DEPTH], stone(behind(u, top)), [back(wall)], [behind(u, top)]);
  const mid = (wide - 1) / 2;
  if (Number.isInteger(mid)) slab(c, wall, [mid + 5 / 16, mid + 11 / 16], [top - 3 / 16, top + 7 / 16], [0, PROUD + 1 / 16], stone(behind(mid, top)), [], [behind(mid, top)]);
}

function shafts(c: Carving, room: CarvedRoom, w: DressingWorld) {
  const { x0, y0, z0, w: W, d: D, height } = room;
  const trim = ambienceOf(room.floor ?? 0, room.ambience)?.trim, tile = trim ? tileFor(MAT[trim], 2) : tileFor(MAT.stone, 2);
  const open = (col: number, row: number) => col >= 0 && row >= 0 && col < W && row < D && room.open[col + row * W] === 1;
  for (const [col, sx] of [[0, -1], [W - 1, 1]]) for (const [row, sz] of [[0, -1], [D - 1, 1]]) {
    const x = x0 + col, z = z0 + row;
    if (!open(col, row) || w.solid(x, y0, z) || !w.solid(x, y0 - 1, z)) continue;
    let top = y0;
    while (top < y0 + height && !w.solid(x, top, z)) top++;
    if (top - y0 < MIN_SHAFT || !w.solid(x, top, z)) continue;
    const walls = (y: number): Cell[] => [[x + sx, y, z], [x, y, z + sz]];
    if (![...Array(top - y0).keys()].every(i => walls(y0 + i).every(q => w.solid(...q)))) continue;
    const hidden = [sx < 0 ? 1 : 0, sz < 0 ? 5 : 4];
    const post = (size: number, a: number, b: number, skip: number[], y: number) => c.box(
      [sx < 0 ? x : x + 1 - size, a, sz < 0 ? z : z + 1 - size], [sx < 0 ? x + size : x + 1, b, sz < 0 ? z + size : z + 1], tile, [...hidden, ...skip], walls(y));
    for (let y = y0; y < top; y++) {
      const foot = y === y0 ? BAND : 0, head = y === top - 1 ? BAND : 0;
      if (foot) post(WIDE, y, y + foot, [DOWN], y);
      post(SHAFT, y + foot, y + 1 - head, [UP, DOWN], y);
      if (head) post(WIDE, y + 1 - head, y + 1, [UP], y);
    }
  }
  for (let row = 1; row < D - 1; row++) for (let col = 1; col < W - 1; col++) {
    const x = x0 + col, z = z0 + row, around = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    let top = y0;
    while (top < y0 + height && w.solid(x, top, z)) top++;
    if (top < y0 + height || around.some(([dx, dz]) => { for (let y = y0; y < top; y++) if (w.solid(x + dx, y, z + dz)) return true; return !w.solid(x + dx, y0 - 1, z + dz) || !w.solid(x + dx, top, z + dz); })) continue;
    const m = w.get?.(x, y0, z) ?? MAT.stone, stone = tileFor(m, 2);
    if (m === MAT.ice) continue;
    const ring = (grow: number, a: number, b: number, skip: number[], y: number) => c.box([x - grow, a, z - grow], [x + 1 + grow, b, z + 1 + grow], stone, skip, [[x, y, z]]);
    ring(COLLAR, y0, y0 + BAND, [DOWN], y0);
    ring(COLLAR, top - BAND, top, [UP], top - 1);
  }
}

export function carve(room: CarvedRoom, doors: readonly CarvedDoor[], w: DressingWorld): Carving {
  const c = new Carving();
  for (const d of doors) if (d.rooms.includes(room.id) && d.y0 === room.y0) arch(c, room, d, w);
  shafts(c, room, w);
  return c;
}

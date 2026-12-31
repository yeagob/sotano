import { AIR, MAT } from '../content/materials';
import { ELEMENTS, EL_FIRE, EL_LAVA, elemKind } from '../content/elements';
import { MAX_PIT } from '../content/rooms';
import type { VoxelWorld } from './world';

export interface FootingRoom { x0: number; y0: number; z0: number; hx: number; hz: number; w: number; d: number; height: number; open: Uint8Array }

const BODY = 0.5 + 0.28;
const MOVES = Array.from({ length: 49 }, (_, i) => [i % 7 - 3, Math.floor(i / 7) - 3]).filter(([c, r]) => (c || r) && Math.hypot(c, r) < 3.2).map(([dc, dr]) => {
  if (Math.abs(dc) === 1 && Math.abs(dr) === 1) return { dc, dr, over: [[dc, 0], [0, dr]] };
  const over: number[][] = [], steps = 40;
  for (let r = -3; r <= 3; r++) for (let c = -3; c <= 3; c++) {
    if (!c && !r || c === dc && r === dr) continue;
    for (let i = 0; i <= steps; i++) if (Math.abs(dc * i / steps - c) < BODY && Math.abs(dr * i / steps - r) < BODY) { over.push([c, r]); break; }
  }
  return { dc, dr, over };
});
const RISE = 2.9;
const APPROACH = [[6, 0], [6, 6], [0, 3], [12, 3]] as const;

export function footing(w: VoxelWorld, rm: FootingRoom) {
  const { w: W, d: D, y0 } = rm, low = y0 - MAX_PIT, H = rm.height + MAX_PIT;
  const inside = (c: number, r: number) => c >= 0 && r >= 0 && c < W && r < D && rm.open[c + r * W] === 1;
  const cell = (c: number, r: number, y: number) => w.idx(rm.x0 + c, y, rm.z0 + r);
  const id = (c: number, r: number, y: number) => c + W * (r + D * (y - low));
  const block = new Uint8Array(W * D * (H + 4)), elem = new Uint8Array(W * D * (H + 4)), at0 = (c: number, r: number, y: number) => id(c, r, y + 1);
  for (let y = low - 1; y < low + H + 3; y++) for (let r = 0; r < D; r++) for (let c = 0; c < W; c++) { const i = cell(c, r, y); block[at0(c, r, y)] = w.generatedAt(i) !== AIR ? 1 : 0; elem[at0(c, r, y)] = w.elem[i]; }
  const solid = (c: number, r: number, y: number) => block[at0(c, r, y)] === 1;
  const kind = (c: number, r: number, y: number) => elemKind(elem[at0(c, r, y)]);
  const burns = (c: number, r: number, y: number) => { const k = kind(c, r, y); return k === EL_LAVA || k === EL_FIRE; };
  const swims = (c: number, r: number, y: number) => !!ELEMENTS[kind(c, r, y)]?.swim && !burns(c, r, y);
  const stands = new Uint8Array(W * D * H), levels: number[][] = [];
  for (let r = 0; r < D; r++) for (let c = 0; c < W; c++) {
    const at: number[] = [];
    if (inside(c, r)) for (let y = low; y < y0 + rm.height; y++) {
      if (solid(c, r, y) || solid(c, r, y + 1) || burns(c, r, y)) continue;
      const wet = swims(c, r, y);
      if (wet ? swims(c, r, y + 1) : !solid(c, r, y - 1)) continue;
      at.push(y);
      stands[id(c, r, y)] = 1;
    }
    levels.push(at);
  }
  const ahead = (c: number, r: number, y: number, reached: (nc: number, nr: number, ny: number) => void) => {
    const open = (nc: number, nr: number, from: number, to: number) => { for (let h = from; h <= to; h++) if (solid(nc, nr, h)) return false; return true; };
    const above = !solid(c, r, y + 2);
    for (const { dc, dr, over } of MOVES) {
      const nc = c + dc, nr = r + dr;
      if (!inside(nc, nr)) continue;
      for (const ny of levels[nc + nr * W]) {
        if (ny > y + (Math.hypot(dc, dr) < RISE ? 1 : 0) || ny > y && !above || !open(nc, nr, ny, Math.max(y, ny) + 1)) continue;
        const head = y + (Math.hypot(dc, dr) > 1.5 || ny > y ? 2 : 1);
        const clear = ([oc, or]: number[]) => inside(c + oc, r + or) && open(c + oc, r + or, y, head) && !burns(c + oc, r + or, y);
        if (over.length && (Math.abs(dc) === 1 && Math.abs(dr) === 1 ? !over.some(clear) : !above || !over.every(clear))) continue;
        reached(nc, nr, ny);
      }
    }
  };
  const from: number[] = [], to: number[] = [], first = new Int32Array(stands.length).fill(-1), prev: number[] = [];
  for (let r = 0; r < D; r++) for (let c = 0; c < W; c++) for (const y of levels[c + r * W]) ahead(c, r, y, (nc, nr, ny) => {
    const a = id(c, r, y), b = id(nc, nr, ny);
    prev.push(first[a]);
    first[a] = from.push(a) - 1;
    to.push(b);
  });
  return { from, to, first, prev, stands, levels, inside, cell, id, solid };
}

export function cutOff(w: VoxelWorld, rm: FootingRoom): Set<number> {
  const { w: W, d: D, y0 } = rm, { from, to, first, prev, stands, levels, inside, cell, id, solid } = footing(w, rm);
  const [oc, or] = [rm.hx - rm.x0, rm.hz - rm.z0];
  const out = new Set<number>(), doors = APPROACH.map(([c, r]): [number, number, number] => [c + oc, r + or, y0]).filter(([c, r, y]) => inside(c, r) && stands[id(c, r, y)]);
  if (!doors.length) return out;
  const last = new Int32Array(stands.length).fill(-1), before = new Int32Array(to.length);
  for (let e = 0; e < to.length; e++) { before[e] = last[to[e]]; last[to[e]] = e; }
  const flood = (head: Int32Array, chain: ArrayLike<number>, end: readonly number[]) => {
    const seen = new Uint8Array(stands.length), queue = [id(...doors[0])];
    seen[queue[0]] = 1;
    for (const a of queue) for (let e = head[a]; e >= 0; e = chain[e]) if (!seen[end[e]]) { seen[end[e]] = 1; queue.push(end[e]); }
    return seen;
  };
  const there = flood(first, prev, to), home = flood(last, before, from);
  for (let r = 0; r < D; r++) for (let c = 0; c < W; c++) for (const y of levels[c + r * W]) {
    const k = id(c, r, y);
    if (there[k] && home[k]) continue;
    if (y > y0 && w.generatedAt(cell(c, r, y - 1)) === MAT.rootbark) {
      let hung = false;
      for (let h = y - 1; h >= y0 && !hung; h--) hung = !solid(c, r, h);
      if (hung) continue;
    }
    out.add(k);
  }
  return out;
}

export function plainAround(w: VoxelWorld, rm: FootingRoom, x: number, z: number): boolean {
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    const c = x + dx - rm.x0, r = z + dz - rm.z0;
    if (c < 0 || r < 0 || c >= rm.w || r >= rm.d || !rm.open[c + r * rm.w]) continue;
    if (w.genGet(x + dx, rm.y0 - 1, z + dz) === AIR) return false;
    for (let y = rm.y0; y < rm.y0 + 4; y++) if (w.genGet(x + dx, y, z + dz) !== AIR) return false;
  }
  return true;
}

export const opensNone = (before: ReadonlySet<number>, after: ReadonlySet<number>) => { for (const k of after) if (!before.has(k)) return false; return true; };

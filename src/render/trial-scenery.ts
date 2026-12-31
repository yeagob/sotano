import * as THREE from 'three';
import { MATERIALS } from '../content/materials';
import { pal, type PalToken } from '../content/palette';
import { elemKind, EL_NONE, EL_WATER } from '../content/elements';
import { tileFor, tileUV } from '../content/tiles';
import { MAT } from '../content/materials';
import { planRoomDressing, unit, type DressingRoom, type DressingWorld } from './dressing-plan';

type P3 = [number, number, number];
type Tones = readonly [PalToken, PalToken, PalToken];
const FACE: Record<string, [number[], number]> = {
  e: [[1, 2, 6, 5], 0.8], w: [[0, 4, 7, 3], 0.8], u: [[3, 2, 6, 7], 1], d: [[0, 1, 5, 4], 0.5], s: [[4, 5, 6, 7], 0.65], n: [[0, 3, 2, 1], 0.65],
};

class Skin {
  pos: number[] = []; col: number[] = []; uv: number[] = [];
  constructor(readonly mat?: { id: number }) {}
  tri(a: P3, b: P3, c: P3, t: PalToken, s = 1, twin = true): void {
    if (this.mat) {
      if (twin) this.tri(a, c, b, t, s, false);
      const flat = Math.max(a[1], b[1], c[1]) - Math.min(a[1], b[1], c[1]) < 0.01, f = (q: number) => q - Math.floor(q);
      const lo = [0, 1, 2].map(i => Math.floor(Math.min(a[i], b[i], c[i]) + 1e-4));
      for (const p of [a, b, c]) {
        const q = p.map((v, i) => Math.min(1, v - lo[i])), wide = Math.abs(a[0] - b[0]) + Math.abs(a[0] - c[0]) > Math.abs(a[2] - b[2]) + Math.abs(a[2] - c[2]);
        this.uv.push(...tileUV(tileFor(this.mat.id, 2), 0, 0).map((v, i) => v + (tileUV(tileFor(this.mat!.id, 2), 1, 1)[i] - v) * (i ? (flat ? q[2] : q[1]) : flat || wide ? q[0] : q[2])));
        this.pos.push(...p); this.col.push(s, s, s);
      }
      return void f;
    }
    const k = new THREE.Color(pal(t));
    for (const p of [a, b, c]) { this.pos.push(...p); this.col.push(k.r * s, k.g * s, k.b * s); }
  }
  quad(a: P3, b: P3, c: P3, d: P3, t: PalToken, s = 1): void {
    if (this.mat) {
      const lo = Math.min(a[1], b[1], c[1], d[1]), hi = Math.max(a[1], b[1], c[1], d[1]), cut = Math.floor(lo + 1e-4) + 1;
      if (hi - cut > 0.01) {
        const at = (p: P3, top: boolean): P3 => [p[0], top ? Math.max(p[1], cut) : Math.min(p[1], cut), p[2]];
        if (Math.abs(a[1] - b[1]) < 0.01 || Math.abs(a[1] - d[1]) < 0.01) { for (const top of [false, true]) this.quad(at(a, top), at(b, top), at(c, top), at(d, top), t, s); return; }
      }
    } this.tri(a, b, c, t, s); this.tri(a, c, d, t, s); }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    if (this.mat) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeBoundingSphere();
    return g;
  }
}

interface Wall { ox: number; oz: number; dx: number; dz: number; ax: number; az: number }
const SIDES = [[-1, 0], [1, 0], [0, -1], [0, 1]] as const;
const wallAt = (x: number, z: number, [sx, sz]: readonly [number, number]): Wall => ({
  ox: x + (sx > 0 ? 1 : 0), oz: z + (sz > 0 ? 1 : 0), dx: -sx, dz: -sz, ax: sx ? 0 : 1, az: sx ? 1 : 0,
});
function slab(s: Skin, w: Wall, u0: number, u1: number, y0: number, y1: number, n0: number, n1: number, t: PalToken, skip = '') {
  const p = (u: number, n: number) => [w.ox + w.ax * u + w.dx * n, w.oz + w.az * u + w.dz * n];
  const [a, b] = [p(u0, n0), p(u1, n1)], x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), z0 = Math.min(a[1], b[1]), z1 = Math.max(a[1], b[1]);
  const q: P3[] = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
  const back = w.dx > 0 ? 'w' : w.dx < 0 ? 'e' : w.dz > 0 ? 'n' : 's';
  for (const [k, [f, shade]] of Object.entries(FACE)) if (k !== back && !skip.includes(k)) s.quad(q[f[0]], q[f[1]], q[f[2]], q[f[3]], t, shade);
}

const PLANTS: Record<number, { tuft: Tones; vine?: Tones; cap?: Tones; share: number }> = {
  1: { tuft: ['mat.moss.dark', 'mat.moss.base', 'mat.moss.hi'], vine: ['mat.cavemoss.dark', 'mat.cavemoss.base', 'mat.moss.base'], share: 0.16 },
  2: { tuft: ['mat.palestone.dark', 'mat.dryleaf.dark', 'mat.dryleaf.base'], vine: ['mat.cavemoss.dark', 'mat.cavemoss.base', 'mat.cavemoss.hi'], share: 0.12 },
  3: { tuft: ['mat.cavemoss.dark', 'mat.cavemoss.base', 'mat.moss.base'], vine: ['mat.cavemoss.dark', 'mat.cavemoss.base', 'mat.cavemoss.hi'], cap: ['limestone.dark', 'limestone.base', 'limestone.hi'], share: 0.2 },
  4: { tuft: ['mat.palestone.dark', 'mat.dryleaf.dark', 'mat.dryleaf.base'], cap: ['copper.dark', 'copper.base', 'copper.hi'], share: 0.1 },
  5: { tuft: ['mat.cavemoss.dark', 'mat.moss.base', 'mat.moss.hi'], vine: ['mat.cavemoss.dark', 'mat.moss.dark', 'mat.moss.base'], cap: ['mat.slate.dark', 'mat.slate.base', 'mat.slate.hi'], share: 0.26 },
  6: { tuft: ['mat.obsidian.dark', 'mat.darkbrick.base', 'mat.stone.base'], share: 0.1 },
  7: { tuft: ['mat.meteorglass.dark', 'mat.meteorglass.base', 'mat.meteorglass.hi'], cap: ['mat.darkbrick.dark', 'mat.darkbrick.base', 'mat.darkbrick.hi'], share: 0.14 },
  8: { tuft: ['mat.stone.dark', 'mat.stone.base', 'mat.stone.hi'], share: 0.08 },
  9: { tuft: ['el.water.surface', 'ore.tin.base', 'ore.tin.hi'], share: 0.12 },
};

export function trialMeshes(floor: number, rooms: readonly (DressingRoom & { template?: string })[], w: DressingWorld): Record<string, THREE.BufferGeometry> {
  const plants = new Skin(), stoneOf = { id: MAT.stone }, arches = new Skin(stoneOf), rubble = new Skin(), windows = new Skin(), look = PLANTS[floor];
  const tone = (x: number, y: number, z: number): Tones => { const r = MATERIALS[w.get!(x, y, z)]?.ramp; return r ? [r[1], r[2], r[3]] : ['mat.stone.dark', 'mat.stone.base', 'mat.stone.hi']; };
  for (const room of rooms) {
    const { id, x0, y0, z0, w: W, d: D, height: H } = room;
    const open = (c: number, r: number) => c >= 0 && r >= 0 && c < W && r < D && room.open[c + r * W] === 1;
    const free = (x: number, z: number) => !w.solid(x, y0, z) && w.solid(x, y0 - 1, z) && elemKind(w.elemAt(x, y0, z)) === EL_NONE;
    const wet = (x: number, z: number) => { for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (const y of [y0, y0 - 1]) if (elemKind(w.elemAt(x + i, y, z + k)) === EL_WATER) return true; return false; };
    const lamps = planRoomDressing(room, w, []).lamps;
    const lit = (x: number, z: number, d: number) => lamps.some(l => Math.hypot(l.x - x, l.z - z) < d);
    const full = (x: number, z: number, top: number) => { for (let y = y0; y <= top; y++) if (!w.solid(x, y, z)) return false; return true; };
    const topOf = (x: number, z: number) => { let y = y0 + H - 1; while (y > y0 && w.solid(x, y, z)) y--; return y; };
    let tufts = 0, vines = 0, stones = 0;
    for (let r = 0; r < D; r++) for (let c = 0; c < W; c++) {
      if (!open(c, r)) continue;
      const x = x0 + c, z = z0 + r, top = topOf(x, z);
      const walls = SIDES.filter(([dx, dz]) => !open(c + dx, r + dz) && full(x + dx, z + dz, Math.min(top, y0 + 3)));
      const doorNear = SIDES.some(([dx, dz]) => !open(c + dx, r + dz) && !w.solid(x + dx, y0 + 1, z + dz))
        || SIDES.some(([dx, dz]) => !open(c + dx, r + dz) && [-1, 1].some(n => !w.solid(x + dx + n * Math.abs(dz), y0 + 1, z + dz + n * Math.abs(dx))));
      if (free(x, z) && walls.length && !doorNear) {
        const roll = unit(id, x, z, 40), chance = look.share * (walls.length > 1 ? 2.2 : 1) * (wet(x, z) ? 1.8 : 1);
        if (roll < chance && tufts < 14) {
          tufts++;
          const [sx, sz] = walls[0], bx = x + 0.5 + sx * 0.22, bz = z + 0.5 + sz * 0.22;
          if (look.cap && unit(id, x, z, 41) < 0.35) for (let i = 0; i < 3; i++) mushroom(plants, bx + (unit(x, z, i, 1) - 0.5) * 0.6, y0, bz + (unit(x, z, i, 2) - 0.5) * 0.6, 0.24 + 0.3 * unit(x, z, i, 3), look.cap);
          else for (let k = 0; k < 2; k++) tuft(plants, bx + (unit(x, z, k, 5) - 0.5) * 0.5, y0, bz + (unit(x, z, k, 6) - 0.5) * 0.5, 0.5 + 0.42 * unit(x, z, k, 7), look.tuft, x * 31 + z * 7 + k);
        } else if (roll > 0.88 && stones < 10) {
          stones++;
          const [sx, sz] = walls[0], t = tone(x + sx, y0 + 1, z + sz);
          for (let i = 0; i < 4; i++) stone(rubble, x + 0.5 + sx * 0.25 + (unit(x, z, i, 8) - 0.5) * 0.8 * (sx ? 0.5 : 1), y0, z + 0.5 + sz * 0.25 + (unit(x, z, i, 9) - 0.5) * 0.8 * (sz ? 0.5 : 1), 0.09 + 0.13 * unit(x, z, i, 10), t, i + x);
        }
      }
      for (const side of walls) {
        if (look.vine && vines < 12 && !lit(x, z, 2) && top - y0 >= 4 && full(x + side[0], z + side[1], top) && unit(id, x, z, 44 + side[0]) < look.share * 0.9) {
          vines++;
          vine(plants, wallAt(x, z, side), top + 1, Math.min(top - y0 - 1, 1.5 + 3 * unit(id, x, z, 45)), look.vine, x * 13 + z);
        }
      }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) if (!open(c + sx, r) && !open(c, r + sz) && full(x + sx, z, top) && full(x, z + sz, top)) {
        stoneOf.id = w.get!(x + sx, y0, z); const t = tone(x + sx, y0, z), a = wallAt(x, z, [sx, 0]), u = sz > 0 ? 1 : 0, s = sz > 0 ? -1 : 1, side = sz > 0 ? 's' : 'n';
        const box = (d: number, lo: number, hi: number, k: PalToken, skip: string) => slab(arches, a, Math.min(u, u + s * d), Math.max(u, u + s * d), lo, hi, 0, d, k, skip + side);
        box(0.3, y0 + 0.4, top + 0.6, t[1], 'ud'); box(0.42, y0, y0 + 0.4, t[2], 'd'); box(0.42, top + 0.6, top + 1, t[2], 'u');
      }
      if (w.solid(x, y0, z) && full(x, z, y0 + H - 2) && w.solid(x, y0 + H - 1, z)) for (const side of SIDES) {
        const nx = x + side[0], nz = z + side[1];
        if (w.solid(nx, y0 + 1, nz) || !open(c + side[0], r + side[1])) continue;
        stoneOf.id = w.get!(x, y0, z); const a = wallAt(nx, nz, [-side[0], -side[1]]), t = tone(x, y0, z), nt = topOf(nx, nz) + 1;
        slab(arches, a, -0.12, 1.12, y0, y0 + 0.4, 0, 0.12, t[2], 'd');
        slab(arches, a, -0.12, 1.12, nt - 0.4, nt, 0, 0.12, t[2], 'u');
        slab(arches, a, -0.06, 1.06, nt - 0.6, nt - 0.4, 0, 0.06, t[0], 'u');
      }
    }
    for (const [sx, sz] of SIDES) {
      const along = sx ? D : W, cell = (i: number) => sx ? [sx < 0 ? 0 : W - 1, i] : [i, sz < 0 ? 0 : D - 1];
      const world = (i: number): [number, number] => { const [c, r] = cell(i); return [x0 + c, z0 + r]; };
      const hole = (i: number) => { const [x, z] = world(i); return i >= 0 && i < along && open(...cell(i) as [number, number]) && [0, 1, 2].every(h => !w.solid(x + sx, y0 + h, z + sz)); };
      let from = -1;
      for (let i = 0; i <= along; i++) {
        if (i < along && hole(i)) { if (from < 0) from = i; continue; }
        if (from >= 0 && i - from >= 2) stoneOf.id = w.get!(world(from)[0] + sx, y0 + 3, world(from)[1] + sz);
        if (from >= 0 && i - from >= 2) door(arches, wallAt(...world(from), [sx, sz]), i - from, y0, tone(world(from)[0] + sx, y0 + 3, world(from)[1] + sz));
        from = -1;
      }
      let run = 0;
      for (let i = 0; i <= along; i++) {
        const ok = i < along && open(...cell(i) as [number, number]) && (() => { const [x, z] = world(i); return !w.solid(x, y0 + 2, z) && !w.solid(x, y0 + 4, z) && !lit(x, z, 1.8) && full(x + sx, z + sz, y0 + 5); })();
        run = ok ? run + 1 : 0;
        if (run === 3 && H >= 6) { const [x, z] = world(i - 2); window1(windows, wallAt(x, z, [sx, sz]), y0 + 2.2, tone(x + sx, y0, z + sz)); run = -3; }
      }
    }
  }
  return { plants: plants.geometry(), arches: arches.geometry(), rubble: rubble.geometry(), windows: windows.geometry() };
}

function door(s: Skin, w: Wall, n: number, y: number, t: Tones) {
  const spring = y + 1.9, mid = n / 2, R = n / 2, up = 1.1;
  const at = (k: number, out: number): [number, number] => { const a = Math.PI * k / 7; return [mid - Math.cos(a) * (R + out), spring + Math.sin(a) * (up + out)]; };
  const P = (u: number, v: number, d: number): P3 => [w.ox + w.ax * u + w.dx * d, v, w.oz + w.az * u + w.dz * d];
  for (let k = 0; k < 7; k++) {
    const [a, b, c, d] = [at(k, -0.12), at(k + 1, -0.12), at(k + 1, 0.34), at(k, 0.34)], depth = k === 3 ? 0.24 : 0.15, tok = t[k === 3 ? 2 : k % 2 ? 1 : 0], shade = k === 3 ? 1 : 0.85;
    s.quad(P(...a, depth), P(...b, depth), P(...c, depth), P(...d, depth), tok, shade);
    s.quad(P(...a, depth), P(...b, depth), P(...b, -0.02), P(...a, -0.02), tok, 0.5);
    s.quad(P(...d, depth), P(...c, depth), P(...c, -0.02), P(...d, -0.02), tok, 0.95);
    const corner: [number, number] = [k < 3 ? 0 : k > 3 ? n : mid, y + 3];
    if (k !== 3) s.tri(P(...a, 0.02), P(...b, 0.02), P(...corner, 0.02), t[0], 0.8);
  }
  s.tri(P(...at(3, -0.12), 0.02), P(...at(4, -0.12), 0.02), P(n, y + 3, 0.02), t[0], 0.8);
  for (const u of [-0.34, n - 0.02]) { slab(s, w, u, u + 0.36, y, spring, 0, 0.15, t[1], 'du'); slab(s, w, u - 0.05, u + 0.41, spring - 0.22, spring, 0, 0.22, t[2]); slab(s, w, u - 0.05, u + 0.41, y, y + 0.3, 0, 0.22, t[2], 'd'); }
}

function window1(s: Skin, w: Wall, y: number, t: Tones) {
  slab(s, w, 0.78, 2.22, y, y + 0.16, 0, 0.24, t[2]);
  for (const u of [0.86, 1.98]) slab(s, w, u, u + 0.16, y + 0.16, y + 1.5, 0, 0.14, t[1], 'd');
  slab(s, w, 1.02, 1.98, y + 0.16, y + 1.5, 0, 0.012, 'ink.void', 'ud');
  slab(s, w, 1.2, 1.8, y + 1.5, y + 1.74, 0, 0.012, 'ink.void', 'ud');
  slab(s, w, 1.02, 1.2, y + 1.5, y + 1.86, 0, 0.14, t[1]); slab(s, w, 1.8, 1.98, y + 1.5, y + 1.86, 0, 0.14, t[1]);
  slab(s, w, 1.2, 1.8, y + 1.74, y + 1.94, 0, 0.16, t[2]);
  for (const u of [1.24, 1.48, 1.72]) slab(s, w, u, u + 0.05, y + 0.16, y + 1.6, 0.02, 0.07, 'iron.dark', 'ud');
}

function tuft(s: Skin, x: number, y: number, z: number, h: number, t: Tones, seed: number) {
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + unit(seed, i) * 0.8, l = h * (0.6 + 0.4 * unit(seed, i, 2)), c = Math.cos(a), d = Math.sin(a), b = 0.055;
    const m: P3 = [x + c * l * 0.22, y + l * 0.62, z + d * l * 0.22], e: P3 = [x + c * l * 0.55, y + l * 0.95, z + d * l * 0.55];
    s.quad([x - d * b, y, z + c * b], [x + d * b, y, z - c * b], [m[0] + d * b, m[1], m[2] - c * b], [m[0] - d * b, m[1], m[2] + c * b], t[i % 2], 0.95);
    s.tri([m[0] - d * b, m[1], m[2] + c * b], [m[0] + d * b, m[1], m[2] - c * b], e, t[i % 3 ? 1 : 2]);
  }
}

function mushroom(s: Skin, x: number, y: number, z: number, h: number, t: Tones) {
  const r = h * 0.22, R = h * 0.62;
  const ring = (q: number, v: number): P3[] => [0, 1, 2, 3, 4].map(i => [x + Math.cos(i * 1.2566) * q, v, z + Math.sin(i * 1.2566) * q]);
  const a = ring(r, y), b = ring(r * 0.7, y + h * 0.7), c = ring(R, y + h * 0.62);
  for (let i = 0; i < 5; i++) {
    const j = (i + 1) % 5;
    s.quad(a[i], a[j], b[j], b[i], 'limestone.dark', 0.8);
    s.tri(c[i], c[j], [x, y + h, z], t[i % 3], 1);
    s.tri(c[j], c[i], [x, y + h * 0.66, z], t[0], 0.5);
  }
}

function stone(s: Skin, x: number, y: number, z: number, r: number, t: Tones, seed: number) {
  const a = unit(seed, 1) * 3, ring = (q: number, v: number): P3[] => [0, 1, 2, 3].map(i => [x + Math.cos(a + i * 1.571) * q * (0.8 + 0.4 * unit(seed, i)), y + v, z + Math.sin(a + i * 1.571) * q]);
  const b = ring(r, 0), c = ring(r * 0.6, r * 1.1);
  for (let i = 0; i < 4; i++) s.quad(b[i], b[(i + 1) % 4], c[(i + 1) % 4], c[i], t[i % 2], i % 2 ? 0.8 : 0.65);
  s.quad(c[0], c[1], c[2], c[3], t[2]);
}

function vine(s: Skin, w: Wall, top: number, len: number, t: Tones, seed: number) {
  const n = Math.round(len * 7);
  for (let i = 0; i < n; i++) {
    const v = top - (i + 0.5) / 7, u = 0.5 + Math.sin(i * 0.5 + seed) * 0.16 + (unit(seed, i) - 0.5) * 0.5 * (1 - i / n * 0.7), q = 0.1 + 0.07 * unit(seed, i, 2), d = 0.04 + 0.08 * unit(seed, i, 3);
    const p = (a: number, b: number, c: number): P3 => [w.ox + w.ax * a + w.dx * c, b, w.oz + w.az * a + w.dz * c];
    s.quad(p(u, v + q, 0.02), p(u + q * 0.8, v, d), p(u, v - q * 1.2, d + 0.05), p(u - q * 0.8, v, d), t[i % 3], 0.9);
  }
}

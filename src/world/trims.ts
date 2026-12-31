import { AIR, MAT } from '../content/materials';
import type { PalToken } from '../content/palette';
import { ATLAS_COLS, ATLAS_ROWS, TILE_PX, tileFor } from '../content/tiles';
import { BLOOM, CORD, HOLLOW, onMask, ROD, SWATCH_PX, SWATCHES_PER_TILE, swatchOf, THEMES, type Theme, type ThemeKey, type Tones } from '../content/landmark-trims';
import { HALLS, PIECES, type HallStyle, type Piece } from '../content/hall-pieces';
import { deck } from './mountain-temple';
import { drift, hash, holds, TILE_SWATCH0, twined, type Hall, type TrimZone, type Wear } from '../content/tile-variants';

type V3 = readonly [number, number, number];
type Cell = (x: number, y: number, z: number) => number;
type Wet = (x: number, y: number, z: number) => boolean;
interface Buffers { readonly pos: number[]; readonly uv: number[]; readonly col: number[]; readonly idx: number[] }
type Paint = number | PalToken;

const PX = 1 / 16;
const E = 1e-6;
const SHADE = { up: 1, down: 0.5, x: 0.8, z: 0.65 } as const;
const INSET = 0.02;

const WALLS = [
  { f: 0, n: [1, 0, 0], u: [0, 0, -1] }, { f: 1, n: [-1, 0, 0], u: [0, 0, 1] },
  { f: 4, n: [0, 0, 1], u: [1, 0, 0] }, { f: 5, n: [0, 0, -1], u: [-1, 0, 0] },
] as const;
type Wall = typeof WALLS[number];
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

const swatchUV = (t: PalToken): [number, number] => {
  const i = swatchOf(t), per = TILE_PX / SWATCH_PX, tile = TILE_SWATCH0 + Math.floor(i / SWATCHES_PER_TILE), n = i % SWATCHES_PER_TILE;
  const x = tile % ATLAS_COLS + (n % per + 0.5) / per, y = Math.floor(tile / ATLAS_COLS) + (Math.floor(n / per) + 0.5) / per;
  return [x / ATLAS_COLS, 1 - y / ATLAS_ROWS];
};
const SPOT = new Map<PalToken, [number, number]>();
const spot = (t: PalToken) => SPOT.get(t) ?? SPOT.set(t, swatchUV(t)).get(t)!;

const within = (lo: number, hi: number): [number, number] => {
  let a = lo - Math.floor(lo + E), b = a + hi - lo;
  if (b > 1) { a = Math.max(0, a - (b - 1)); b = Math.min(1, a + hi - lo); }
  return [a, b];
};

class Shaper {
  tone = 1;
  constructor(private readonly out: Buffers) {}

  poly(points: readonly V3[], uv: readonly (readonly [number, number])[], shade: number) {
    const { pos, uv: tex, col, idx } = this.out, v0 = pos.length / 3, l = shade * this.tone;
    points.forEach((p, i) => { pos.push(p[0], p[1], p[2]); const t = uv[uv.length === 1 ? 0 : i]; tex.push(t[0], t[1]); col.push(l, l, l); });
    for (let i = 2; i < points.length; i++) idx.push(v0, v0 + i - 1, v0 + i);
  }

  flat(points: readonly V3[], t: PalToken, shade = 1, both = false) {
    this.poly(points, [spot(t)], shade);
    if (both) this.poly([...points].reverse(), [spot(t)], shade * 0.88);
  }

  box(lo: V3, hi: V3, paint: Paint, hidden = 0) {
    const [x0, y0, z0] = lo, [x1, y1, z1] = hi;
    const face = (bit: number, p: readonly V3[], shade: number, a: readonly [number, number], b: readonly [number, number], flip: boolean) => {
      if (hidden & 1 << bit) return;
      if (typeof paint === 'string') { this.poly(p, [spot(paint)], shade); return; }
      const tile = tileFor(paint, bit), tx = tile % ATLAS_COLS, ty = Math.floor(tile / ATLAS_COLS);
      const [a0, a1] = within(a[0], a[1]), [b0, b1] = within(b[0], b[1]);
      const at = (q: number, r: number): [number, number] => [(tx + INSET + (1 - 2 * INSET) * (flip ? 1 - q : q)) / ATLAS_COLS, 1 - (ty + 1 - INSET - (1 - 2 * INSET) * r) / ATLAS_ROWS];
      const [l, r] = flip ? [a1, a0] : [a0, a1];
      this.poly(p, [at(l, b0), at(r, b0), at(r, b1), at(l, b1)], shade);
    };
    face(0, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], SHADE.x, [z0, z1], [y0, y1], true);
    face(1, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], SHADE.x, [z0, z1], [y0, y1], false);
    face(2, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], SHADE.up, [x0, x1], [z0, z1], false);
    face(3, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], SHADE.down, [x0, x1], [z0, z1], false);
    face(4, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], SHADE.z, [x0, x1], [y0, y1], false);
    face(5, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], SHADE.z, [x0, x1], [y0, y1], true);
  }
}

const bit = (n: V3) => n[0] > 0 ? 0 : n[0] < 0 ? 1 : n[1] > 0 ? 2 : n[1] < 0 ? 3 : n[2] > 0 ? 4 : 5;
const UP = 1 << 2, DOWN = 1 << 3;

interface Face { readonly x: number; readonly y: number; readonly z: number; readonly w: Wall }
const on = ({ x, y, z, w }: Face, a: number, b: number, d: number): V3 => [
  x + 0.5 + w.n[0] * (0.5 + d) + w.u[0] * (a - 0.5), y + b, z + 0.5 + w.n[2] * (0.5 + d) + w.u[2] * (a - 0.5),
];

type Masks = { readonly [K in keyof Theme]?: Uint8Array };
const MASKS = Object.fromEntries(Object.entries(THEMES).map(([k, t]) => [k, Object.fromEntries(Object.entries(t).flatMap(([part, v]) => typeof v === 'object' && 'on' in v ? [[part, onMask(v.on)]] : []))])) as Record<ThemeKey, Masks>;
const PANES = Object.fromEntries(Object.entries(THEMES).map(([k, t]) => [k, t.pane ? MAT[t.pane.beside] : -1])) as Record<ThemeKey, number>;

const HALL_MASKS = new Map(Object.entries(HALLS).map(([k, h]) => [k, onMask(h!.on)]));
const THIN = 0.075;

class Trimmer {
  zone!: TrimZone;
  private readonly s: Shaper;
  private readonly o: readonly [number, number, number];

  constructor(out: Buffers, wear: Wear, private readonly at: Cell, private readonly wet: Wet) {
    this.s = new Shaper(out);
    this.o = wear.origin;
  }

  private roll(x: number, y: number, z: number, seed: number) { return hash(this.o[0] + x, this.o[1] + y, this.o[2] + z, seed); }
  private field(x: number, y: number, z: number, scale: number, seed: number) { return drift(this.o[0] + x, this.o[1] + y, this.o[2] + z, scale, seed); }
  private clear(x: number, y: number, z: number) { return this.at(x, y, z) === AIR && !this.wet(x, y, z); }

  private slab(q: Face, a: readonly [number, number], b: readonly [number, number], d: readonly [number, number], paint: Paint, hidden = 0) {
    const p = on(q, a[0], b[0], d[0]), r = on(q, a[1], b[1], d[1]);
    const back = bit([-q.w.n[0], 0, -q.w.n[2]]);
    this.s.box([Math.min(p[0], r[0]), p[1], Math.min(p[2], r[2])], [Math.max(p[0], r[0]), r[1], Math.max(p[2], r[2])], paint, hidden | 1 << back);
  }

  cell(x: number, y: number, z: number, m: number, key: ThemeKey, dressed: boolean) {
    const t = THEMES[key], k = MASKS[key], { at } = this;
    this.s.tone = 0.96 + 0.06 * this.roll(x, y, z, 401);
    for (const w of WALLS) {
      const fx = x + w.n[0], fz = z + w.n[2];
      if (at(fx, y, fz) !== AIR) continue;
      if (dressed && !this.wet(fx, y, fz)) this.wall({ x, y, z, w }, m, key, t, k);
    }
    if (!dressed) return;
    if (this.clear(x, y + 1, z)) this.top(x, y, z, m, t, k);
    if (this.clear(x, y - 1, z)) this.under(x, y, z, m, t, k);
  }

  indoors(x: number, y: number, z: number, m: number, hall: Hall, style: HallStyle, mask: Uint8Array) {
    const Y = this.o[1] + y;
    if (mask[m] && Y < hall.y1) for (const w of WALLS) if (this.clear(x + w.n[0], y, z + w.n[2])) this.panel({ x, y, z, w }, hall, style);
    if (this.clear(x, y + 1, z)) this.ground(x, y, z, hall, style);
    if (Y > hall.floor + 3 && this.clear(x, y - 1, z)) this.dangle(x, y, z, hall, style);
  }

  private chamber(x: number, z: number, hall: Hall, style: HallStyle) {
    const X = this.o[0] + x, Z = this.o[2] + z, i = Math.floor((X - hall.x) / hall.px), j = Math.floor((Z - hall.z) / hall.pz);
    const cx = hall.x + (i + 0.5) * hall.px + 0.5, cz = hall.z + (j + 0.5) * hall.pz + 0.5, dx = X + 0.5 - cx, dz = Z + 0.5 - cz;
    if (Math.abs(dx) > hall.hx || Math.abs(dz) > hall.hz || hall.climbs && i === 3 && j === 3) return undefined;
    const roll = (seed: number) => hash(i, seed, j, 1009);
    return { cx, cz, dx, dz, roll, kind: style.chambers[hall.trades ? (3 - i + j + 4) % 4 : Math.floor(roll(1) * style.chambers.length)] };
  }

  private level(hall: Hall, X: number, Z: number) {
    if (!hall.climbs) return hall.floor;
    return hall.floor + deck(Math.max(Math.abs(X - hall.x - 28), Math.abs(Z - hall.z - 28)));
  }

  private panel(q: Face, hall: Hall, style: HallStyle) {
    const { x, y, z, w } = q, fx = x + w.n[0], fz = z + w.n[2], room = this.chamber(fx, fz, hall, style);
    if (!room || Math.abs(room.dx - w.n[0]) <= hall.hx && Math.abs(room.dz - w.n[2]) <= hall.hz) return;
    const X = this.o[0] + fx, Z = this.o[2] + fz, Y = this.o[1] + y, side = w.u[0] + w.u[2], along = (w.u[0] ? room.dx : room.dz) * side - 0.5;
    const solid = (s: number) => this.at(fx + w.u[0] * s, y, fz + w.u[2] * s) !== AIR;
    const ends = (solid(-1) ? 1 << bit([-w.u[0], 0, -w.u[2]]) : 0) | (solid(1) ? 1 << bit([w.u[0], 0, w.u[2]]) : 0), low = this.level(hall, X, Z) - Y;
    if (low > 4.5) return;
    for (const [, , y0, y1, , z1, tone] of style.courses) {
      const b0 = Math.max(0, y0 + low), b1 = Math.min(1, y1 + low);
      if (b1 > b0) this.slab(q, [0, 1], [b0, b1], [0, z1], tone, ends);
    }
    for (const [n, slot] of style.slots.entries()) {
      const off = slot - along;
      if (Math.abs(off - 0.5) > 2.2 || room.roll(20 + w.f * 3 + n) > style.share) continue;
      const list = room.kind.walls, piece = PIECES[list[Math.floor(room.roll(50 + w.f * 3 + n) * list.length)] as keyof typeof PIECES] as readonly Piece[];
      const base = this.level(hall, w.u[0] ? Math.floor(room.cx + slot * side) : X, w.u[2] ? Math.floor(room.cz + slot * side) : Z) - Y;
      if (hall.climbs && base !== low && (base < low - 1 || base > low + 1)) continue;
      for (const [x0, x1, y0, y1, z0, z1, tone] of piece) {
        const a0 = Math.max(0, x0 + off), a1 = Math.min(1, x1 + off), b0 = Math.max(0, y0 + base), b1 = Math.min(1, y1 + base);
        if (a1 - a0 < 0.002 || b1 - b0 < 0.002) continue;
        const cut = (a0 > x0 + off ? 1 << bit([-w.u[0], 0, -w.u[2]]) : 0) | (a1 < x1 + off ? 1 << bit([w.u[0], 0, w.u[2]]) : 0) | (b0 > y0 + base ? DOWN : 0) | (b1 < y1 + base ? UP : 0);
        if (z1 <= THIN) this.s.flat([on(q, a0, b0, z1), on(q, a1, b0, z1), on(q, a1, b1, z1), on(q, a0, b1, z1)], tone, w.n[0] ? SHADE.x + 0.08 : SHADE.z + 0.14);
        else this.slab(q, [a0, a1], [b0, b1], [z0, z1], tone, cut);
      }
    }
  }

  private ground(x: number, y: number, z: number, hall: Hall, style: HallStyle) {
    const room = this.chamber(x, z, hall, style), X = this.o[0] + x, Z = this.o[2] + z, top = y + 1;
    if (!room || this.o[1] + y + 1 !== this.level(hall, X, Z)) return;
    const { dx, dz, kind, roll } = room;
    if (kind.floors.length) {
      const turn = roll(3) < 0.5, piece = PIECES[kind.floors[Math.floor(roll(4) * kind.floors.length)] as keyof typeof PIECES] as readonly Piece[];
      for (const [u0, u1, , h, v0, v1, tone] of piece) {
        const [x0, x1, z0, z1] = turn ? [v0, v1, u0, u1] : [u0, u1, v0, v1];
        const a0 = Math.max(-0.5, x0 - dx) + 0.5, a1 = Math.min(0.5, x1 - dx) + 0.5, c0 = Math.max(-0.5, z0 - dz) + 0.5, c1 = Math.min(0.5, z1 - dz) + 0.5;
        if (a1 - a0 < 0.002 || c1 - c0 < 0.002) continue;
        this.s.flat([[x + a0, top + h, z + c1], [x + a1, top + h, z + c1], [x + a1, top + h, z + c0], [x + a0, top + h, z + c0]], tone, 1);
      }
    }
    if (Math.abs(dx) !== hall.hx - 0.5 || Math.abs(dz) !== hall.hz - 0.5 || !kind.nooks.length) return;
    const sx = Math.sign(dx), sz = Math.sign(dz), corner = (sx > 0 ? 1 : 0) + (sz > 0 ? 2 : 0);
    if (roll(10 + corner) > 0.55 || this.at(x + sx, top, z) === AIR || this.at(x, top, z + sz) === AIR) return;
    this.stand(PIECES[kind.nooks[Math.floor(roll(15 + corner) * kind.nooks.length)] as keyof typeof PIECES] as readonly Piece[], x + 0.5 + sx * 0.08, top, z + 0.5 + sz * 0.08, DOWN);
  }

  private stand(piece: readonly Piece[], x: number, y: number, z: number, hidden: number) {
    for (const [x0, x1, y0, y1, z0, z1, tone] of piece) this.s.box([x + x0, y + y0, z + z0], [x + x1, y + y1, z + z1], tone, y0 === 0 ? hidden : 0);
  }

  private dangle(x: number, y: number, z: number, hall: Hall, style: HallStyle) {
    const room = this.chamber(x, z, hall, style);
    if (!room || !room.kind.hung.length || room.dx + (hall.climbs ? 2 : 0) !== (hall.hx % 1 ? 0 : 0.5) || room.dz !== (hall.hz % 1 ? 0 : 0.5)) return;
    const x0 = x + (hall.hx % 1 ? 0.5 : 0), z0 = z + (hall.hz % 1 ? 0.5 : 0);
    this.stand(PIECES[room.kind.hung[0] as keyof typeof PIECES] as readonly Piece[], x0, y, z0, 0);
  }

  private wall(q: Face, m: number, key: ThemeKey, t: Theme, k: Masks) {
    const { x, y, z, w } = q, { at } = this, fx = x + w.n[0], fz = z + w.n[2], r = (seed: number) => this.roll(x, y, z, seed + w.f);
    const side = (s: number): V3 => [x + w.u[0] * s, y, z + w.u[2] * s];
    const outer = (s: number) => at(...side(s)) === AIR && at(fx + w.u[0] * s, y, fz + w.u[2] * s) === AIR;
    const open = at(x, y + 1, z) === AIR && at(fx, y + 1, fz) === AIR, foot = at(fx, y - 1, fz) !== AIR;
    const lip = open && k.lip?.[m] === 1 && r(410) >= t.lip!.broken;
    if (lip) {
      const reach = w.n[0] !== 0 ? 2 * PX : 0;
      this.slab(q, [outer(-1) ? -reach : 0, 1 + (outer(1) ? reach : 0)], [11 * PX, 1], [0, 2 * PX], m);
    }
    if (open && k.cap?.[m] && at(fx, y - 1, fz) === AIR && this.capped(x, y, z, t)) this.cap(q, t.cap!.tones);
    if (k.quoin?.[m] && w.n[0] !== 0 && !lip && !open) for (const s of [-1, 1]) {
      if (!outer(s) || r(420) < 0.12) continue;
      const long = (this.o[1] + y & 1) === 0 ? 8 * PX : 5 * PX, depth = 1.5 * PX;
      this.slab(q, s < 0 ? [-depth, long] : [1 - long, 1 + depth], [PX, 15 * PX], [-long, depth], m);
    }
    if (k.stud?.[m] && !open && !foot && this.o[1] + y > 0 && (this.o[1] + y) % t.stud!.every === t.stud!.row && r(430) > 0.1) this.stud(q, t.stud!.tones);
    if (k.pane?.[m]) for (const s of [-1, 1]) {
      if (at(...side(s)) === PANES[key]) this.slab(q, s < 0 ? [0, 3 * PX] : [13 * PX, 1], [0, 1], [0, 2 * PX], m, UP | DOWN);
    }
    if (k.pane?.[m]) for (const s of [-1, 1]) if (at(x, y + s, z) === PANES[key]) this.slab(q, [0, 1], s < 0 ? [0, 4 * PX] : [12 * PX, 1], [0, 3 * PX], m);
    if (k.rib?.[m]) this.rib(q, m, t);
    if (k.knot?.[m] && !open && !foot && r(450) < t.knot!.share) this.knot(q, m);
    const shade = k.fungus || k.vine ? this.field(x, y, z, 5, 455) : 1;
    if (k.fungus?.[m] && !open && shade < 0.42 && r(460) < t.fungus!.share) this.fungus(q, t.fungus!.tones);
    const lush = k.vine?.[m] ? twined(this.zone, this.o[0] + x, this.o[1] + y, this.o[2] + z) : 0;
    if (k.vine?.[m] && (lush || this.vined(q, t))) this.vine(q, t.vine!.tones, lush);
    if (k.banner?.[m]) this.banner(q, t, k.banner);
    if (k.net?.[m] && !open) this.net(q, t, k.net);
    if (k.rope?.[m] && open) this.rope(q);
    if (k.spray?.[m] && r(480) < t.spray!.share) this.spray(q, m, t.spray!.tones);
  }

  private stud(q: Face, tones: Tones) {
    const a = [on(q, 0.5, 2 * PX, 0.01), on(q, 14 * PX, 0.5, 0.01), on(q, 0.5, 14 * PX, 0.01), on(q, 2 * PX, 0.5, 0.01)], tip = on(q, 0.5, 0.5, 3 * PX);
    a.forEach((p, i) => this.s.flat([p, a[(i + 1) % 4], tip], tones[[0, 1, 2, 1][i]], 0.95));
  }

  private capped(x: number, y: number, z: number, t: Theme) { return this.field(x, y, z, 4, 415) < t.cap!.reach; }

  private cap(q: Face, tones: Tones) {
    const { x, y, z, w } = q;
    for (let i = 0; i < 2; i++) {
      const long = (2 + Math.floor(this.roll(x, y, z, 416 + w.f + i * 9) * 7)) * PX;
      this.slab(q, [i / 2, i / 2 + 0.5], [1 - long, 1 + 1.5 * PX], [0, (2.5 + i * 0.5) * PX], tones[2 - (long > 6 * PX ? 1 : 0)]);
    }
  }

  private ribbed(x: number, y: number, z: number, w: Wall, share: number) {
    const lane = hash(this.o[0] + x, w.f, this.o[2] + z, 440);
    return lane < share * 1.6 && drift(this.o[0] + x * 3, (this.o[1] + y) / 2.2, this.o[2] + z * 3, 2, 441) < 0.55;
  }

  private rib(q: Face, m: number, t: Theme) {
    const { x, y, z, w } = q, { at } = this, share = t.rib!.share;
    if (!this.ribbed(x, y, z, w, share)) return;
    const lane = hash(this.o[0] + x, w.f, this.o[2] + z, 442), wide = (4 + Math.floor(lane * 6)) * PX, from = (2 + Math.floor(hash(this.o[0] + x, w.f, this.o[2] + z, 443) * (12 - wide / PX))) * PX;
    const more = (s: number) => at(x, y + s, z) === m && at(x + w.n[0], y + s, z + w.n[2]) === AIR && this.ribbed(x, y + s, z, w, share);
    const up = more(1), down = more(-1), deep = (lane < 0.4 ? 3 : lane < 0.8 ? 4 : 6) * PX;
    this.slab(q, [from, from + wide], [down ? 0 : 4 * PX, up ? 1 : 12 * PX], [0, deep], m, (up ? UP : 0) | (down ? DOWN : 0));
  }

  private knot(q: Face, m: number) {
    this.slab(q, [2 * PX, 14 * PX], [4 * PX, 12 * PX], [0, 2 * PX], m);
    this.slab(q, [4 * PX, 12 * PX], [2 * PX, 14 * PX], [0, 3 * PX], m);
    this.slab(q, [6 * PX, 10 * PX], [5 * PX, 11 * PX], [3 * PX, 3.2 * PX], HOLLOW);
  }

  private fungus(q: Face, tones: Tones) {
    const { x, y, z, w } = q, r = (n: number) => this.roll(x, y, z, 500 + w.f + n * 7), big = r(9) < 0.4, many = big ? 1 : 2 + Math.floor(r(0) * 2);
    for (let i = 0; i < many; i++) {
      const size = big ? 0.55 + 0.4 * r(i + 1) : 0.2 + 0.24 * r(i + 1), a = 0.3 + 0.4 * r(i + 4), b = 0.12 + i * 0.3, h = 0.07 + size * 0.12;
      const ring = (v: number, g: number) => [0, 1, 2, 3, 4].map(j => { const c = j * Math.PI / 4; return on(q, a + Math.cos(c) * size * g, b + v, Math.sin(c) * size * g); });
      const top = ring(h, 1), low = ring(0, 0.7), crown = on(q, a, b + h * 1.5, 0);
      for (let j = 0; j < 4; j++) {
        this.s.flat([crown, top[j + 1], top[j]].reverse(), tones[1], 1);
        this.s.flat([low[j + 1], low[j], top[j], top[j + 1]].reverse(), tones[2], 0.95);
      }
      this.s.flat([low[0], low[1], low[2], low[3], low[4]], tones[0], 0.7);
    }
  }

  private vined({ x, y, z }: Face, t: Theme) {
    return drift(this.o[0] + x * 1.6, (this.o[1] + y) * 0.45, this.o[2] + z * 1.6, 4, 470) < t.vine!.reach;
  }

  private vine(q: Face, tones: Tones, lush: number) {
    const { x, y, z, w } = q, wave = this.o[1] + y;
    for (let i = 0; i < 6; i++) {
      const v = (i + 0.5) / 6, r = this.roll(x, y, z, 520 + w.f + i * 11), size = (0.11 + 0.09 * this.roll(x, y, z, 590 + w.f + i * 11)) * (lush ? 1.55 : 1);
      const a = 0.5 + Math.sin((wave + v) * 1.9 + hash(this.o[0] + x, 0, this.o[2] + z, 471) * 6) * 0.2 + (r - 0.5) * (lush ? 0.8 : 0.5), d = 0.02 + 0.09 * this.roll(x, y, z, 660 + w.f + i * 11);
      const [l, h] = [Math.max(0.02, a - size * 0.75), Math.min(0.98, a + size * 0.75)];
      this.s.flat([on(q, a, v + size, 0.015), on(q, l, v, d), on(q, a, v - size, d + 0.05), on(q, h, v, d)], tones[Math.floor(r * 2.99)], 0.8 + 0.2 * v);
    }
    if (lush === 2) this.slab(q, [0.36, 0.52], [0, 1], [0, 1.6 * PX], CORD[0], UP | DOWN);
    if (!lush || this.roll(x, y, z, 720 + w.f) > 0.2) return;
    const a = 0.25 + 0.5 * this.roll(x, y, z, 730 + w.f), b = 0.25 + 0.5 * this.roll(x, y, z, 740 + w.f), e = 0.19, d = 0.17, tint = BLOOM[this.roll(x, y, z, 750 + w.f) < 0.7 ? 1 : 0];
    for (let i = 0; i < 4; i++) {
      const c = i * Math.PI / 2 + 0.5, u = Math.cos(c) * e, v = Math.sin(c) * e;
      this.s.flat([on(q, a, b, d - 0.04), on(q, a + (u + v) * 0.55, b + (v - u) * 0.55, d), on(q, a + u, b + v, d + 0.03), on(q, a + (u - v) * 0.55, b + (v + u) * 0.55, d)].reverse(), tint, 1, true);
    }
    this.slab(q, [a - 0.05, a + 0.05], [b - 0.05, b + 0.05], [d - 0.05, d + 0.04], BLOOM[2]);
  }

  private hung(x: number, y: number, z: number, w: Wall, every: number, period: number, long: number, mask: Uint8Array, from = 0) {
    const X = this.o[0] + x, Y = this.o[1] + y, Z = this.o[2] + z, along = w.n[0] ? Z : X, plane = w.n[0] ? X : Z;
    const turn = Math.floor(hash(plane, w.f, Math.floor(Y / period), 530) * every);
    if (((along + turn) % every + every) % every !== 0 || Y < this.zone.y0 + from || Y % period < 3 || Y % period >= 3 + long) return false;
    if (hash(along, Math.floor(Y / period), plane, 531) < 0.2) return false;
    return mask[this.at(x, y, z)] === 1 && this.clear(x + w.n[0], y, z + w.n[2]);
  }

  private banner(q: Face, t: Theme, mask: Uint8Array) {
    const { x, y, z, w } = q, b = t.banner!, is = (s: number) => this.hung(x, y + s, z, w, b.every, b.period, b.long, mask, b.from);
    if (!is(0)) return;
    const up = is(1), down = is(-1);
    if (!up && !down) return;
    const [dark, base, mark] = b.tones, top = up ? 1 : 13 * PX, low = down ? 0 : 6 * PX, d = 1.5 * PX, e = 2 * PX;
    this.s.flat([on(q, e, low, d), on(q, 1 - e, low, d), on(q, 1 - e, top, d), on(q, e, top, d)], base, 0.9);
    for (const a of [e, 1 - e - PX]) this.s.flat([on(q, a, low, d + 0.01), on(q, a + PX, low, d + 0.01), on(q, a + PX, top, d + 0.01), on(q, a, top, d + 0.01)], dark, 0.9);
    if (!up) this.slab(q, [0, 1], [13 * PX, 15 * PX], [0, 2.5 * PX], ROD);
    if (!down) {
      this.s.flat([on(q, e, 0, d), on(q, 0.5, low, d), on(q, e, low, d)], base, 0.82);
      this.s.flat([on(q, 1 - e, 0, d), on(q, 1 - e, low, d), on(q, 0.5, low, d)], base, 0.82);
    }
    if (up && down || !up && down && !is(-1)) this.s.flat([on(q, 0.5, 0.2, d + 0.02), on(q, 0.72, 0.5, d + 0.02), on(q, 0.5, 0.8, d + 0.02), on(q, 0.28, 0.5, d + 0.02)], mark, 0.95);
  }

  private net(q: Face, t: Theme, mask: Uint8Array) {
    const { x, y, z, w } = q;
    const is = (s: number) => this.hung(x, y + s, z, w, t.net!.every, 64, 61, mask);
    if (!is(0) || this.roll(x, 0, z, 540) < 0.35) return;
    const line = (a0: number, b0: number, a1: number, b1: number) => {
      const len = Math.hypot(a1 - a0, b1 - b0);
      if (len < 0.01) return;
      const du = (b1 - b0) / len * 0.022, dv = -(a1 - a0) / len * 0.022;
      this.s.flat([on(q, a0 + du, b0 + dv, 0.05), on(q, a1 + du, b1 + dv, 0.05), on(q, a1 - du, b1 - dv, 0.05), on(q, a0 - du, b0 - dv, 0.05)], CORD[1], 0.9, true);
    };
    for (let i = 0; i < 4; i++) {
      const c = i / 4;
      line(c, 0, 1, 1 - c); line(0, c + 0.25, 0.75 - c, 1);
      line(1 - c, 0, 0, 1 - c); line(1, c + 0.25, 0.25 + c, 1);
    }
    if (!is(1)) this.slab(q, [0, 1], [14 * PX, 1], [0, 2 * PX], CORD[0]);
  }

  private rope(q: Face) {
    const { x, z, w } = q, along = (w.n[0] ? this.o[2] + z : this.o[0] + x), k = (along % 4 + 4) % 4, way = w.u[0] + w.u[2] > 0;
    const sag = (p: number) => 0.62 - 0.5 * (1 - (p / 2 - 1) ** 2), at = (a: number) => sag(way ? k + a : k + 1 - a);
    for (const [a0, a1] of [[0, 0.5], [0.5, 1]]) for (const [low, high, d, tone] of [[0, 0.1, 0.07, CORD[2]], [-0.045, 0, 0.05, CORD[0]]] as const)
      this.s.flat([on(q, a0, at(a0) + low, d), on(q, a1, at(a1) + low, d), on(q, a1, at(a1) + high, d), on(q, a0, at(a0) + high, d)], tone, 0.9, true);
    if (k === 0) this.slab(q, way ? [0, 3 * PX] : [13 * PX, 1], [8 * PX, 14 * PX], [0, 3 * PX], CORD[0]);
  }

  private spray(q: Face, m: number, tones: Tones) {
    const { x, y, z, w } = q, tone = m === MAT.youngleaf ? 2 : 1;
    for (let i = 0; i < 2; i++) {
      const r = (n: number) => this.roll(x, y, z, 700 + w.f + n * 7 + i * 41), a = 0.25 + 0.5 * r(0), b = 0.3 + 0.5 * r(1), size = 0.3 + 0.25 * r(2), lean = (r(3) - 0.5) * 0.5, out = 0.25 + 0.25 * r(4);
      this.s.flat([on(q, a, b + 0.1, 0), on(q, a - size * 0.45 + lean, b - size * 0.2, out * 0.6), on(q, a + lean, b - size * 0.7, out), on(q, a + size * 0.45 + lean, b - size * 0.2, out * 0.6)], tones[Math.max(0, tone - (i & 1))], 0.95, true);
    }
  }

  private top(x: number, y: number, z: number, m: number, t: Theme, k: Masks) {
    const { at } = this, r = (seed: number) => this.roll(x, y, z, seed), solid = (dx: number, dz: number, dy = 1) => at(x + dx, y + dy, z + dz) !== AIR;
    const walls = SIDES.filter(([dx, dz]) => solid(dx, dz));
    const ground = y + 1;
    if (k.drift?.[m]) for (const [dx, dz] of walls) {
      const ux = Math.abs(dz), uz = Math.abs(dx);
      const lasts = (s: number) => solid(dx + ux * s, dz + uz * s) && !solid(ux * s, uz * s) && at(x + ux * s, y, z + uz * s) !== AIR && k.drift![at(x + ux * s, y, z + uz * s)] === 1;
      const rise = (s: number) => {
        if (!lasts(s)) return 0;
        const px = x + (dx > 0 ? 1 : 0) + (ux && s > 0 ? 1 : 0), pz = z + (dz > 0 ? 1 : 0) + (uz && s > 0 ? 1 : 0);
        return Math.max(0, t.drift!.reach - this.field(px, y, pz, 3, 810)) * 1.9;
      };
      const a = rise(-1), b = rise(1);
      if (a + b < 0.05) continue;
      const p = (s: number, h: number, out: number): V3 => {
        const e = s < 0 ? 0 : 1;
        return ux ? [x + e, ground + h, z + (dz > 0 ? 1 - out : out)] : [x + (dx > 0 ? 1 - out : out), ground + h, z + e];
      };
      const wide = (h: number) => Math.min(1, 0.25 + h * 1.3), mid = (h: number, s: number) => p(s, h * 0.42, wide(h) * 0.42);
      const flip = ux ? dz < 0 : dx > 0;
      const strip = (q: V3[], tone: PalToken, shade: number) => this.s.flat(flip ? q : q.reverse(), tone, shade);
      strip([p(-1, a, 0), mid(a, -1), mid(b, 1), p(1, b, 0)], t.drift!.tones[2], 0.97);
      strip([mid(a, -1), p(-1, 0.004, wide(a)), p(1, 0.004, wide(b)), mid(b, 1)], t.drift!.tones[1], 1);
    }
    if (k.cap?.[m] && walls.length < 2 && this.capped(x, y, z, t) && SIDES.some(([dx, dz]) => !solid(dx, dz) && !solid(dx, dz, 0) && !solid(dx, dz, -1)))
      this.s.flat([[x, ground + 1.5 * PX, z + 1], [x + 1, ground + 1.5 * PX, z + 1], [x + 1, ground + 1.5 * PX, z], [x, ground + 1.5 * PX, z]], t.cap!.tones[2], 1);
    if (k.tuft?.[m]) {
      const share = walls.length ? t.tuft!.share : t.tuft!.open, meadow = this.field(x, y, z, 6, 820);
      if (r(821) < share * (walls.length ? 1 : meadow < 0.4 ? 4 : 0.5)) this.tuft(x, ground, z, walls, t.tuft!.tones, r(822) < t.tuft!.bloom);
    }
    if (k.litter?.[m] && this.field(x, y, z, 5, 830) < 0.5 && r(831) < t.litter!.share * 2) for (let i = 0; i < 3; i++) {
      const a = r(832 + i) * 6.28, cx = x + 0.2 + 0.6 * r(836 + i), cz = z + 0.2 + 0.6 * r(840 + i), s = 0.09 + 0.06 * r(844 + i), c = Math.cos(a) * s, d = Math.sin(a) * s, h = ground + 0.015 + i * 0.004;
      this.s.flat([[cx + c, h, cz + d], [cx + d * 0.5, h + 0.03, cz - c * 0.5], [cx - c, h, cz - d], [cx - d * 0.5, h + 0.03, cz + c * 0.5]], t.litter!.tones[i], 1);
    }
    if (!walls.length) return;
    const [wx, wz] = walls[Math.floor(r(850) * walls.length)], cx = x + 0.5 + wx * 0.26, cz = z + 0.5 + wz * 0.26;
    if (k.chips?.[m] && r(851) < t.chips!.share) for (let i = 0; i < 4; i++) {
      const s = 0.05 + 0.08 * r(852 + i);
      this.s.box([cx + (r(856 + i) - 0.5) * 0.45 - s, ground, cz + (r(860 + i) - 0.5) * 0.45 - s], [cx + (r(856 + i) - 0.5) * 0.45 + s, ground + s * 1.4, cz + (r(860 + i) - 0.5) * 0.45 + s], t.chips!.tones[1 + (i & 1)], DOWN);
    }
    else if (k.crystal?.[m] && r(870) < t.crystal!.share) for (let i = 0; i < 4; i++) {
      const a = i * 2.1 + r(871) * 3, off = i ? 0.17 : 0, tall = i ? 0.25 + 0.25 * r(872 + i) : 0.55 + 0.35 * r(876);
      this.shard([cx + Math.cos(a) * off, ground, cz + Math.sin(a) * off], i ? 0.075 : 0.12, tall, Math.cos(a) * off * 0.9, Math.sin(a) * off * 0.9, t.crystal!.tones);
    }
  }

  private shard([x, y, z]: V3, wide: number, tall: number, lx: number, lz: number, tones: Tones) {
    const ring = (h: number, k: number, g: number) => [0, 1, 2, 3].map((i): V3 => { const a = i * Math.PI / 2 + 0.6; return [x + lx * k + Math.cos(a) * wide * g, h, z + lz * k + Math.sin(a) * wide * g]; });
    const foot = ring(y, 0, 0.8), waist = ring(y + tall * 0.6, 0.6, 1), tip: V3 = [x + lx, y + tall, z + lz], shade = [tones[1], tones[0], tones[1], tones[2]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, up = tall > 0;
      const q = [foot[i], waist[i], waist[j], foot[j]], c = [waist[i], tip, waist[j]];
      this.s.flat(up ? q : q.reverse(), shade[i], 0.95);
      this.s.flat(up ? c : c.reverse(), shade[j], 1);
    }
  }

  private tuft(x: number, y: number, z: number, walls: readonly (readonly [number, number])[], tones: Tones, bloom: boolean) {
    const r = (n: number) => this.roll(x, y, z, 900 + n), [wx, wz] = walls[0] ?? [0, 0];
    const cx = x + 0.5 + wx * 0.2 + (r(1) - 0.5) * 0.3, cz = z + 0.5 + wz * 0.2 + (r(2) - 0.5) * 0.3, tall = 0.35 + 0.35 * r(3);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + r(4 + i), l = tall * (0.6 + 0.4 * r(10 + i)), c = Math.cos(a), d = Math.sin(a), b = 0.06;
      const p: V3[] = [[cx - d * b, y, cz + c * b], [cx + d * b, y, cz - c * b], [cx + c * l * 0.5, y + l, cz + d * l * 0.5]];
      this.s.flat(p, tones[i % 3], 1, true);
    }
    if (!bloom) return;
    for (let i = 0; i < 2; i++) {
      const a = r(20 + i) * 6.28, h = tall * (0.9 + 0.35 * r(24 + i)), hx = cx + Math.cos(a) * 0.16, hz = cz + Math.sin(a) * 0.16, s = 0.07;
      this.s.flat([[cx - 0.015, y, cz], [cx + 0.015, y, cz], [hx, y + h, hz]], tones[1], 1, true);
      this.s.box([hx - s, y + h - 0.02, hz - s], [hx + s, y + h + 0.05, hz + s], BLOOM[i]);
      this.s.box([hx - s * 0.4, y + h + 0.05, hz - s * 0.4], [hx + s * 0.4, y + h + 0.08, hz + s * 0.4], BLOOM[2], DOWN);
    }
  }

  private under(x: number, y: number, z: number, m: number, t: Theme, k: Masks) {
    const { at } = this, r = (seed: number) => this.roll(x, y, z, seed), eave = SIDES.filter(([dx, dz]) => at(x + dx, y, z + dz) === AIR);
    if (k.haunch?.[m]) this.haunch(x, y, z, m);
    if (!k.hang?.[m]) return;
    const { kind, share, tones } = t.hang!, deep = y - 2 >= -1 && this.clear(x, y - 2, z) ? 1.7 : 0.85;
    if (kind === 'icicle') {
      if (r(601) >= share * (eave.length ? 1 : 0.25)) return;
      const [ex, ez] = eave[0] ?? [0, 0];
      for (let i = 0; i < 3; i++) {
        const px = x + 0.5 + ex * 0.32 + (ex ? 0 : (r(602 + i) - 0.5) * 0.7), pz = z + 0.5 + ez * 0.32 + (ez ? 0 : (r(606 + i) - 0.5) * 0.7);
        this.shard([px, y, pz], 0.07 + 0.07 * r(610 + i), -Math.min(deep, 0.35 + r(614 + i) * (i ? 0.7 : 1.35)), 0, 0, tones);
      }
      return;
    }
    if (kind === 'bunting') {
      if (!eave.length || r(620) >= share) return;
      const [ex, ez] = eave[0];
      for (let i = 0; i < 3; i++) {
        const a = (i + 0.5) / 3, half = 0.12, px = ex ? x + 0.5 + ex * 0.42 : x + a, pz = ez ? z + 0.5 + ez * 0.42 : z + a, [hx, hz] = ex ? [0, half] : [half, 0];
        this.s.flat([[px - hx, y, pz - hz], [px + hx, y, pz + hz], [px, y - 0.34, pz]], tones[(i + Math.floor(r(621) * 3)) % 3], 0.9, true);
      }
      return;
    }
    if (kind === 'leaf') {
      if (r(630) >= share) return;
      const cx = x + 0.3 + 0.4 * r(631), cz = z + 0.3 + 0.4 * r(632), long = deep * (0.5 + 0.5 * r(633)), n = Math.ceil(long * 4);
      this.s.box([cx - 0.02, y - long, cz - 0.02], [cx + 0.02, y, cz + 0.02], tones[0], UP | DOWN);
      for (let i = 0; i < n; i++) {
        const a = i * 2.4 + r(634) * 6, v = y - (i + 0.6) / n * long, s = 0.24 * (1 - i / n * 0.4), c = Math.cos(a) * s, d = Math.sin(a) * s;
        this.s.flat([[cx, v, cz], [cx + c * 0.6 - d * 0.35, v - 0.05, cz + d * 0.6 + c * 0.35], [cx + c, v - 0.16, cz + d], [cx + c * 0.6 + d * 0.35, v - 0.05, cz + d * 0.6 - c * 0.35]], tones[i % 3], 0.95, true);
      }
      return;
    }
    if (r(640) >= share) return;
    let px = x + 0.3 + 0.4 * r(641), pz = z + 0.3 + 0.4 * r(642);
    const long = deep * (0.5 + 0.5 * r(643)), n = Math.ceil(long / 0.4);
    for (let i = 0; i < n; i++) {
      const s = 0.16 * (1 - i / n) + 0.03, h = long / n;
      this.s.box([px - s, y - (i + 1) * h, pz - s], [px + s, y - i * h, pz + s], tones[i % 2 ? 1 : 2], UP | (i < n - 1 ? DOWN : 0));
      px += (r(644 + i) - 0.5) * 0.12; pz += (r(650 + i) - 0.5) * 0.12;
    }
  }

  private haunch(x: number, y: number, z: number, m: number) {
    const { at } = this, air = (dx: number, dy: number, dz: number) => at(x + dx, y + dy, z + dz) === AIR;
    for (const [nx, nz] of [[1, 0], [0, 1]] as const) {
      if (!air(nx, 0, nz) && !air(-nx, 0, -nz)) continue;
      const [px, pz] = [nz, nx];
      for (const s of [-1, 1]) {
        if (air(px * s, -1, pz * s) || !air(-px * s, -1, -pz * s) || air(px * s, 0, pz * s)) continue;
        if (!air(px * s + nx, -1, pz * s + nz) && !air(px * s - nx, -1, pz * s - nz)) continue;
        for (const [from, to, wide] of [[0, 3, 10], [3, 6, 6], [6, 10, 3]]) {
          const span = (c: number, along: number): [number, number] => along ? s < 0 ? [c, c + wide * PX] : [c + 1 - wide * PX, c + 1] : [c + PX, c + 1 - PX];
          const [x0, x1] = span(x, px), [z0, z1] = span(z, pz);
          this.s.box([x0, y - to * PX, z0], [x1, y - from * PX, z1], m, UP | 1 << bit([px * s, 0, pz * s]));
        }
      }
    }
  }
}

export function trim(out: Buffers, wear: Wear, size: number, at: Cell, wet: Wet): number {
  const [ox, oy, oz] = wear.origin, t = new Trimmer(out, wear, at, wet);
  for (const zone of wear.zones ?? []) {
    t.zone = zone;
    const x0 = Math.max(0, zone.x0 - ox), x1 = Math.min(size, zone.x1 - ox), y0 = Math.max(0, zone.y0 - oy), y1 = Math.min(size, zone.y1 - oy), z0 = Math.max(0, zone.z0 - oz), z1 = Math.min(size, zone.z1 - oz);
    for (let z = z0; z < z1; z++) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const m = at(x, y, z);
      if (m === AIR) continue;
      t.cell(x, y, z, m, zone.theme, !wear.bare?.some(b => holds(b, ox + x, oy + y, oz + z)));
    }
  }
  const near = out.idx.length;
  for (const { hall, theme } of wear.zones ?? []) {
    const style = HALLS[theme], mask = HALL_MASKS.get(theme);
    if (!hall || !style || !mask) continue;
    const from = (lo: number, o: number) => Math.max(0, lo - o), to = (hi: number, o: number) => Math.min(size, hi - o);
    for (let z = from(hall.z0, oz); z < to(hall.z1, oz); z++) for (let y = from(hall.y0, oy); y < to(hall.y1, oy); y++) for (let x = from(hall.x0, ox); x < to(hall.x1, ox); x++) {
      const m = at(x, y, z);
      if (m !== AIR && !wear.bare?.some(b => holds(b, ox + x, oy + y, oz + z))) t.indoors(x, y, z, m, hall, style, mask);
    }
  }
  return near;
}

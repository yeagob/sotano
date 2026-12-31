import { EL_LAVA, EL_WATER } from './elements';
import { AIR, MAT, MATERIALS } from './materials';
import { SWATCHES, SWATCHES_PER_TILE, THEMES, type ThemeKey } from './landmark-trims';
import { TILE_CRACK0, CRACK_STAGES, TILE_LOG_TOP } from './tiles';

export const VARIED = ['brick', 'stone', 'deepstone', 'loam', 'flagstone', 'rubble', 'wetbrick', 'ashlar', 'slate', 'darkbrick',
  'palestone', 'meteorglass', 'solarglass', 'obsidian', 'ice', 'moss'] as const;
export const ASHEN: ReadonlySet<string> = new Set(['deepstone', 'darkbrick', 'meteorglass', 'solarglass', 'obsidian']);
export const VARIANTS = ['alt', 'worn', 'growth', 'fringe', 'climb'] as const;
export type Variant = typeof VARIANTS[number];

export const TILE_VARIANT0 = TILE_CRACK0 + CRACK_STAGES;
export const TILE_FRAME0 = TILE_VARIANT0 + VARIED.length * VARIANTS.length;
export const FRAME_STONE = ['', '', 'flagstone', 'stone', 'wetbrick', 'palestone', 'slate', 'loam', 'ashlar', 'limestone'] as const;

export const OUTER = ['log', 'rootbark', 'oldbark', 'bough', 'logtop', 'diamond', 'crate', 'raftwood'] as const;
export const TILE_OUTER0 = TILE_FRAME0 + FRAME_STONE.length;
export const TILE_SWATCH0 = TILE_OUTER0 + OUTER.length * VARIANTS.length;
export const SWATCH_TILES = Math.ceil(SWATCHES.length / SWATCHES_PER_TILE);
const OUTER_ROW = new Map<string, number>(OUTER.map((k, i) => [k, i]));
export const outerSource = (key: typeof OUTER[number]) => key === 'logtop' ? TILE_LOG_TOP : MAT[key];
export const outerTile = (key: string, variant: Variant) => OUTER_ROW.has(key) ? TILE_OUTER0 + OUTER_ROW.get(key)! * VARIANTS.length + KIND[variant] : -1;

const ROW = new Int8Array(256).fill(-1);
VARIED.forEach((key, i) => { ROW[MAT[key]] = i; });
const KIND = Object.fromEntries(VARIANTS.map((v, i) => [v, i])) as Record<Variant, number>;

export function variantTile(material: number, variant: Variant): number {
  return ROW[material] < 0 ? -1 : TILE_VARIANT0 + ROW[material] * VARIANTS.length + KIND[variant];
}

export function frameTile(material: number, floor: number): number {
  return material === MAT.frame && FRAME_STONE[floor] ? TILE_FRAME0 + floor : -1;
}

const LAST = 9, BAND = 16, BOTTOM = 6, ROOMS_TOP = BOTTOM + LAST * BAND;
export const wornFloor = (y: number) => LAST - Math.floor((y - BOTTOM) / BAND);
const GROWTH = [0, 0.4, 0.36, 0.55, 0.34, 0.62, 0.4, 0.42, 0.36, 0.42];
const WET = 0.2, WORN = 0.1, ALT = 0.45;
const GROWTH_SEED = 71, TONE_SEED = 33, BLOCK_SEED = 9, FACE_SEED = 200, TURN_SEED = 300;

export function hash(x: number, y: number, z: number, seed: number): number {
  let h = Math.imul(x | 0, 0x9e3779b1) ^ Math.imul(y | 0, 0x85ebca6b) ^ Math.imul(z | 0, 0xc2b2ae35) ^ seed;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h ^= h >>> 12;
  h = Math.imul(h, 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

export function drift(x: number, y: number, z: number, scale: number, seed: number): number {
  const X = x / scale, Y = y / scale, Z = z / scale, a = Math.floor(X), b = Math.floor(Y), c = Math.floor(Z);
  const ease = (t: number) => t * t * (3 - 2 * t), u = ease(X - a), v = ease(Y - b), w = ease(Z - c);
  let sum = 0;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++)
    sum += hash(a + i, b + j, c + k, seed) * (i ? u : 1 - u) * (j ? v : 1 - v) * (k ? w : 1 - w);
  return sum;
}

export interface Plain { readonly x0: number; readonly y0: number; readonly z0: number; readonly x1: number; readonly y1: number; readonly z1: number }
export interface Hall extends Plain { readonly x: number; readonly z: number; readonly px: number; readonly pz: number; readonly hx: number; readonly hz: number; readonly floor: number; readonly climbs?: true; readonly trades?: true }
export interface TrimZone extends Plain { readonly hall?: Hall; readonly theme: ThemeKey }
export interface Wear { readonly origin: readonly [number, number, number]; readonly plain?: readonly Plain[]; readonly zones?: readonly TrimZone[]; readonly bare?: readonly Plain[] }

export const holds = (b: Plain, x: number, y: number, z: number) => x >= b.x0 && x < b.x1 && y >= b.y0 && y < b.y1 && z >= b.z0 && z < b.z1;

export function twined(zone: TrimZone, x: number, y: number, z: number): 0 | 1 | 2 {
  const turns = THEMES[zone.theme].vine?.twine;
  if (!turns) return 0;
  const dx = x + 0.5 - (zone.x0 + zone.x1) / 2, dz = z + 0.5 - (zone.z0 + zone.z1) / 2, far = Math.hypot(dx, dz);
  if (far < 3) return 0;
  const lap = Math.atan2(dz, dx) / (2 * Math.PI) * turns + y / 34 + (drift(x, y, z, 11, 473) - 0.5) * 0.45;
  const off = Math.abs(lap - Math.round(lap)) * 2 * Math.PI * far / turns;
  const half = (0.9 + 1.8 * drift(x, y, z, 6, 474)) * Math.min(2.2, Math.max(1, far / 12));
  return off < half * 0.55 ? 2 : off < half ? 1 : 0;
}

const BARKED = new Set<number>([MAT.log, MAT.rootbark, MAT.oldbark]);
const SPUN = new Set<number>([MAT.bough, MAT.leaves, MAT.youngleaf, MAT.ice]);
const keyOf = (m: number, face: number) => BARKED.has(m) && (face === 2 || face === 3) ? 'logtop' : MATERIALS[m]?.key ?? '';
const GROWS = Object.fromEntries(Object.entries(THEMES).map(([k, t]) => [k, new Set(t.grows)])) as unknown as Record<ThemeKey, ReadonlySet<string>>;

type Axis = readonly [number, number, number];
type Cell = (x: number, y: number, z: number) => number;

export class WearPainter {
  private readonly tones: Float32Array;
  private readonly growth: Float32Array;

  constructor(private readonly wear: Wear, private readonly size: number, private readonly at: Cell, private readonly near: (kind: number, x: number, y: number, z: number) => boolean) {
    this.tones = new Float32Array((size + 1) ** 3);
    this.growth = new Float32Array(size ** 3).fill(-1);
  }

  covers(x: number, y: number, z: number): boolean {
    const [ox, oy, oz] = this.wear.origin, X = ox + x, Y = oy + y, Z = oz + z, k = wornFloor(Y);
    if (this.zone(x, y, z)) return true;
    if (k < 1 || k > LAST) return false;
    return !this.wear.plain?.some(b => X >= b.x0 && X < b.x1 && Y >= b.y0 && Y < b.y1 && Z >= b.z0 && Z < b.z1);
  }

  zone(x: number, y: number, z: number): TrimZone | undefined {
    if (!this.wear.zones?.length) return undefined;
    const [ox, oy, oz] = this.wear.origin;
    return this.wear.zones.find(b => holds(b, ox + x, oy + y, oz + z));
  }

  turn(m: number, face: number, x: number, y: number, z: number): number {
    const flat = face === 2 || face === 3;
    if (!(flat ? BARKED.has(m) || SPUN.has(m) : BARKED.has(m) || m === MAT.leaves || m === MAT.youngleaf) || !this.zone(x, y, z)) return 0;
    const [ox, oy, oz] = this.wear.origin, roll = hash(ox + x, oy + y, oz + z, TURN_SEED + face);
    return flat ? Math.floor(roll * 4) : roll < 0.5 ? 4 : 0;
  }

  private outside(zone: TrimZone, m: number, face: number, x: number, y: number, z: number, n: Axis, u: Axis, v: Axis): number {
    const { theme } = zone;
    const key = keyOf(m, face), [ox, oy, oz] = this.wear.origin, { at } = this, fx = x + n[0], fy = y + n[1], fz = z + n[2];
    const pick = (variant: Variant) => OUTER_ROW.has(key) ? outerTile(key, variant) : variantTile(m, variant);
    if (pick('alt') < 0) return -1;
    const roll = hash(ox + x, oy + y, oz + z, FACE_SEED + face);
    if (n[1] === 0 && (BARKED.has(m) || m === MAT.bough)) {
      const ivy = twined(zone, ox + x, oy + y, oz + z);
      if (ivy === 2 || ivy === 1 && roll < 0.55) return pick('growth');
    }
    if (GROWS[theme].has(key) && n[1] >= 0) {
      const g = drift(ox + x, oy + y, oz + z, 4.5, GROWTH_SEED);
      const reach = g >= THEMES[theme].growth + WET ? 0 : this.near(EL_LAVA, fx, fy, fz) ? -1 : THEMES[theme].growth + (this.near(EL_WATER, fx, fy, fz) ? WET : 0);
      if (n[1] === 1) {
        let edge = false;
        for (const s of [-1, 1]) for (const a of [u, v]) edge ||= at(fx + a[0] * s, fy, fz + a[2] * s) !== AIR;
        if (g < reach - 0.06 && roll < (edge ? 0.85 : 0.5)) return pick('growth');
      } else {
        if (g < reach + 0.05 && at(x, y + 1, z) === AIR) return pick('fringe');
        if (g < reach + 0.05 && at(fx, fy - 1, fz) !== AIR) return pick('climb');
        if (g < reach - 0.06 && at(fx, fy + 1, fz) !== AIR) return pick('fringe');
        if (BARKED.has(m) && g < reach - 0.14 && roll < 0.8) return pick('growth');
      }
    }
    return roll < WORN ? pick('worn') : roll < ALT ? pick('alt') : -1;
  }

  block(x: number, y: number, z: number): number {
    const [ox, oy, oz] = this.wear.origin;
    return 0.94 + 0.08 * hash(ox + x, oy + y, oz + z, BLOCK_SEED);
  }

  corner(x: number, y: number, z: number): number {
    const i = x + (this.size + 1) * (y + (this.size + 1) * z), [ox, oy, oz] = this.wear.origin;
    const [low, span, scale] = this.wear.zones?.length && oy > ROOMS_TOP ? this.wear.zones.some(b => b.theme === 'trunk' || b.theme === 'crown') ? [0.68, 0.6, 7] : [0.82, 0.36, 7] : [0.8, 0.28, 5];
    if (span > 0.5) return this.tones[i] ||= low + span * (0.6 * drift(ox + x, (oy + y) * 0.22, oz + z, 4, TONE_SEED) + 0.4 * drift(ox + x, oy + y, oz + z, 13, TONE_SEED + 1));
    return this.tones[i] ||= low + span * drift(ox + x, oy + y, oz + z, scale, TONE_SEED);
  }

  tile(m: number, face: number, x: number, y: number, z: number, n: Axis, u: Axis, v: Axis): number {
    const [ox, oy, oz] = this.wear.origin, k = wornFloor(oy + y);
    const zone = this.zone(x, y, z);
    if (zone) return this.outside(zone, m, face, x, y, z, n, u, v);
    if (m === MAT.frame) return frameTile(m, k);
    if (ROW[m] < 0) return -1;
    const fx = x + n[0], fy = y + n[1], fz = z + n[2], { at } = this;
    const i = x + this.size * (y + this.size * z);
    if (this.growth[i] < 0) this.growth[i] = drift(ox + x, oy + y, oz + z, 3.5, GROWTH_SEED);
    const g = this.growth[i], roll = hash(ox + x, oy + y, oz + z, FACE_SEED + face), reach = g >= GROWTH[k] + WET + 0.05 ? 0 : this.near(EL_LAVA, fx, fy, fz) ? -1 : GROWTH[k] + (this.near(EL_WATER, fx, fy, fz) ? WET : 0);
    if (n[1] === 1 && m !== MAT.palestone) {
      let beside = false, edge = false;
      for (const s of [-1, 1]) for (const a of [u, v]) {
        beside ||= m !== MAT.moss && at(x + a[0] * s, y, z + a[2] * s) === MAT.moss;
        edge ||= at(fx + a[0] * s, fy, fz + a[2] * s) !== AIR;
      }
      if (beside && reach >= 0 ? roll < 0.7 : g < reach - 0.12 && roll < (edge ? 0.75 : 0.3)) return variantTile(m, 'growth');
    } else if (n[1] === 0) {
      if (g < reach + 0.05 && at(x, y + 1, z) === AIR) return variantTile(m, 'fringe');
      if (g < reach + 0.04 && at(fx, fy - 1, fz) !== AIR) return variantTile(m, 'climb');
      if (g < reach - 0.08 && at(fx, fy + 1, fz) !== AIR) return variantTile(m, 'fringe');
    }
    return roll < WORN ? variantTile(m, 'worn') : roll < ALT ? variantTile(m, 'alt') : -1;
  }
}

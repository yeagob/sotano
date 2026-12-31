import { EL_LAVA, EL_WATER } from './elements';
import { AIR, MAT } from './materials';
import { TILE_CRACK0, CRACK_STAGES } from './tiles';

export const VARIED = ['brick', 'stone', 'deepstone', 'loam', 'flagstone', 'rubble', 'wetbrick', 'ashlar', 'slate', 'darkbrick',
  'palestone', 'meteorglass', 'solarglass', 'obsidian', 'ice', 'moss'] as const;
export const ASHEN: ReadonlySet<string> = new Set(['deepstone', 'darkbrick', 'meteorglass', 'solarglass', 'obsidian']);
export const VARIANTS = ['alt', 'worn', 'growth', 'fringe', 'climb'] as const;
export type Variant = typeof VARIANTS[number];

export const TILE_VARIANT0 = TILE_CRACK0 + CRACK_STAGES;
export const TILE_FRAME0 = TILE_VARIANT0 + VARIED.length * VARIANTS.length;
export const FRAME_STONE = ['', '', 'flagstone', 'stone', 'wetbrick', 'palestone', 'slate', 'loam', 'ashlar', 'limestone'] as const;

const ROW = new Int8Array(256).fill(-1);
VARIED.forEach((key, i) => { ROW[MAT[key]] = i; });
const KIND = Object.fromEntries(VARIANTS.map((v, i) => [v, i])) as Record<Variant, number>;

export function variantTile(material: number, variant: Variant): number {
  return ROW[material] < 0 ? -1 : TILE_VARIANT0 + ROW[material] * VARIANTS.length + KIND[variant];
}

export function frameTile(material: number, floor: number): number {
  return material === MAT.frame && FRAME_STONE[floor] ? TILE_FRAME0 + floor : -1;
}

const LAST = 9, BAND = 16, BOTTOM = 6;
export const wornFloor = (y: number) => LAST - Math.floor((y - BOTTOM) / BAND);
const GROWTH = [0, 0.4, 0.36, 0.55, 0.34, 0.62, 0.4, 0.42, 0.36, 0.42];
const WET = 0.2, WORN = 0.1, ALT = 0.45;
const GROWTH_SEED = 71, TONE_SEED = 33, BLOCK_SEED = 9, FACE_SEED = 200;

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
export interface Wear { readonly origin: readonly [number, number, number]; readonly plain?: readonly Plain[] }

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
    if (k < 1 || k > LAST) return false;
    return !this.wear.plain?.some(b => X >= b.x0 && X < b.x1 && Y >= b.y0 && Y < b.y1 && Z >= b.z0 && Z < b.z1);
  }

  block(x: number, y: number, z: number): number {
    const [ox, oy, oz] = this.wear.origin;
    return 0.94 + 0.08 * hash(ox + x, oy + y, oz + z, BLOCK_SEED);
  }

  corner(x: number, y: number, z: number): number {
    const i = x + (this.size + 1) * (y + (this.size + 1) * z), [ox, oy, oz] = this.wear.origin;
    return this.tones[i] ||= 0.8 + 0.28 * drift(ox + x, oy + y, oz + z, 5, TONE_SEED);
  }

  tile(m: number, face: number, x: number, y: number, z: number, n: Axis, u: Axis, v: Axis): number {
    const [ox, oy, oz] = this.wear.origin, k = wornFloor(oy + y);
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

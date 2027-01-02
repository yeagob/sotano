import { AIR, MAT } from '../content/materials';
import { hash3 } from '../core/rng';
import { BIOME, type Biomes, type Structure } from './biomes';
import { OUTER_LANDMARK_KEYS, overlapStructures, type OuterLandmarkKey, type OuterLandmarks } from './outer-landmark';

export const WAY_AXES = [0, Math.PI / 2, Math.PI, -Math.PI / 2] as const;
export const WAY_HALF = 3;
export const WAY_COL = 56;
export const WAY_PASS_CLEAR = 0.3;
export const WAY_SUMMIT_CLEAR = 0.27;
const COL_FLAT = 10, COL_RISE = 72;

export const TRAIL_FROM = 34;
export const TRAIL_SOLID = 62;
export const TRAIL_TO = 136;

export const PLAIN_STONES = [152, 200, 248] as const;
export const ARCH_AT = 299;
export const ARCH_HEIGHT = 9;
const ARCH_OPEN = 4;
const OUTER_FIRST = 616, OUTER_STEP = 80, MARKER_FROM = 450, MARKER_LEAD = 72;
const STONE_SIDE = 4;
const PLAIN_STONE_HEIGHT = 3, OUTER_STONE_HEIGHT = 5;

const WAY_BIOME = { port: BIOME.sea, desert: BIOME.desert, mountain: BIOME.mountains, ice: BIOME.ice } as const;
const WAY_BODY: Record<OuterLandmarkKey, number> = { port: MAT.log, desert: MAT.palestone, mountain: MAT.ashlar, ice: MAT.ice };

export interface WayLight { readonly kind: 'stone' | 'arch'; readonly along: number; readonly x: number; readonly d: number; readonly z: number }
export interface GuidedWay { readonly key: OuterLandmarkKey; readonly axis: { readonly x: number; readonly z: number }; readonly lights: readonly WayLight[] }
export interface GuidedWays { readonly ways: readonly GuidedWay[]; readonly structures: readonly Structure[] }

const angleDiff = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

export function nearestWay(a: number): number {
  let best: number = WAY_AXES[0];
  for (const axis of WAY_AXES) if (Math.abs(angleDiff(a, axis)) < Math.abs(angleDiff(a, best))) best = axis;
  return best;
}

export function passClearOfWays(a: number): number {
  const off = angleDiff(a, nearestWay(a));
  return Math.abs(off) >= WAY_PASS_CLEAR ? a : a - off + (off < 0 ? -WAY_PASS_CLEAR : WAY_PASS_CLEAR);
}

export function summitClearOfWays(a: number, from: number, to: number): number {
  const off = angleDiff(a, nearestWay(a));
  if (Math.abs(off) >= WAY_SUMMIT_CLEAR) return a;
  const way = a - off;
  return way - from > to - way ? way - WAY_SUMMIT_CLEAR : way + WAY_SUMMIT_CLEAR;
}

export function wayCol(a: number, crest: number, radius: number): number {
  const arc = Math.abs(angleDiff(a, nearestWay(a))) * radius;
  const low = Math.min(crest, WAY_COL);
  return low + (crest - low) * smooth(COL_FLAT, COL_RISE, arc);
}

export function alongWay(dx: number, dz: number): number {
  const ax = Math.abs(dx), az = Math.abs(dz);
  return Math.min(ax, az) <= WAY_HALF ? Math.max(ax, az) : -1;
}

export function trailAt(seed: number, dx: number, dz: number): number {
  const ax = Math.abs(dx), az = Math.abs(dz), along = Math.max(ax, az), side = ax >= az ? dz : dx;
  if (along < TRAIL_FROM || along > TRAIL_TO || Math.min(ax, az) > 6) return AIR;
  const turn = ax >= az ? (dx > 0 ? 0 : 1) : dz > 0 ? 2 : 3;
  const phase = hash3(seed ^ 0x3a71, turn, 0, 0) * Math.PI * 2;
  const bend = 2.4 * Math.sin(along * 0.07 + phase) * smooth(TRAIL_FROM + 4, TRAIL_SOLID, along);
  const off = Math.abs(side - bend), fade = 1 - smooth(TRAIL_SOLID, TRAIL_TO, along);
  const roll = hash3(seed ^ 0x3a72, dx, turn, dz);
  if (off <= 1.5) return roll < 0.25 + 0.75 * fade ? (roll < 0.1 ? MAT.moss : MAT.dirt) : AIR;
  return off <= 2.6 && roll < 0.45 * fade ? (roll < 0.16 ? MAT.moss : MAT.dirt) : AIR;
}

function stoneAt(key: OuterLandmarkKey, x: number, z: number, ground: number, height: number): { structure: Structure; top: number } {
  const base = Math.max(0, ground), top = base + height, body = WAY_BODY[key];
  return {
    top,
    structure: {
      key: `waystone-${key}`, x0: x - 1, x1: x + 1, z0: z - 1, z1: z + 1, d0: Math.min(base, ground) - 2, d1: top,
      at: (px, d, pz, g) => {
        const edge = Math.abs(px - x) + Math.abs(pz - z);
        if (d <= g) return -1;
        if (edge === 0) return d === top ? MAT.starstone : d < top ? body : -1;
        if (edge === 1) return d <= base + 1 ? MAT.rubble : -1;
        return d <= base ? MAT.rubble : -1;
      },
    },
  };
}

function archAt(key: OuterLandmarkKey, cx: number, cz: number, axis: { x: number; z: number }): Structure {
  const x = cx + axis.x * ARCH_AT, z = cz + axis.z * ARCH_AT, wide = ARCH_OPEN + 3, body = WAY_BODY[key];
  const sx = axis.x ? 1 : wide, sz = axis.z ? 1 : wide;
  return {
    key: `way-arch-${key}`, x0: x - sx, x1: x + sx, z0: z - sz, z1: z + sz, d0: 1, d1: ARCH_HEIGHT + 1,
    at: (px, d, pz) => {
      const side = Math.abs(axis.x ? pz - z : px - x), deep = Math.abs(axis.x ? px - x : pz - z);
      if (d < 1 || d > ARCH_HEIGHT + 1) return -1;
      const pillar = side > ARCH_OPEN && side <= ARCH_OPEN + 2;
      if (d === 1) return side > ARCH_OPEN && !(side === wide && deep === 1) ? MAT.rubble : -1;
      if (deep === 1) return d === ARCH_HEIGHT && side <= ARCH_OPEN + 2 ? body : -1;
      if (pillar && d < ARCH_HEIGHT - 1) return d === 4 ? MAT.rubble : body;
      if (d === ARCH_HEIGHT - 1) return side >= ARCH_OPEN && side <= ARCH_OPEN + 2 ? body : -1;
      if (d === ARCH_HEIGHT) return side === 0 ? MAT.starstone : body;
      return d > ARCH_HEIGHT && side <= 1 ? body : -1;
    },
  };
}

export function buildGuidedWays(cx: number, cz: number, biomes: Biomes, plans: OuterLandmarks, ground: (x: number, z: number) => number): GuidedWays {
  const ways: GuidedWay[] = [], structures: Structure[] = [];
  for (const key of OUTER_LANDMARK_KEYS) {
    const plan = plans[key], axis = biomes.directionOf(WAY_BIOME[key]);
    if (!plan || !axis) continue;
    const lights: WayLight[] = [];
    const place = (along: number, side: number, height: number) => {
      const x = cx + axis.x * along - axis.z * side, z = cz + axis.z * along + axis.x * side;
      const { structure, top } = stoneAt(key, x, z, ground(x, z), height);
      if ([...biomes.structures, ...structures].some(s => overlapStructures(s, structure))) return;
      structures.push(structure);
      lights.push({ kind: 'stone', along, x, d: top, z });
    };
    PLAIN_STONES.forEach((along, i) => place(along, i % 2 ? -STONE_SIDE : STONE_SIDE, PLAIN_STONE_HEIGHT));
    const arch = archAt(key, cx, cz, axis);
    structures.push(arch);
    lights.push({ kind: 'arch', along: ARCH_AT, x: cx + axis.x * ARCH_AT, d: ARCH_HEIGHT, z: cz + axis.z * ARCH_AT });
    const radial = (plan.entrance.x - cx) * axis.x + (plan.entrance.z - cz) * axis.z;
    const sideways = (plan.entrance.x - cx) * axis.z - (plan.entrance.z - cz) * axis.x;
    const last = radial - Math.sqrt(Math.max(0, MARKER_FROM ** 2 - sideways ** 2)) + MARKER_LEAD - OUTER_STEP / 2;
    for (let i = 0; OUTER_FIRST + i * OUTER_STEP <= last; i++) place(OUTER_FIRST + i * OUTER_STEP, i % 2 ? -STONE_SIDE : STONE_SIDE, OUTER_STONE_HEIGHT);
    ways.push({ key, axis, lights });
  }
  return { ways, structures };
}

export const WAY_REACH = 14;

export class WayProgress {
  private readonly lit = new Map<OuterLandmarkKey, number>();

  constructor(private readonly ways: readonly GuidedWay[], private readonly cx: number, private readonly cz: number) {
    for (const w of ways) this.lit.set(w.key, 1);
  }

  litOn(key: OuterLandmarkKey): number { return this.lit.get(key) ?? 0; }

  reach(x: number, z: number): { key: OuterLandmarkKey; index: number } | null {
    const dx = x - this.cx, dz = z - this.cz;
    let fresh: { key: OuterLandmarkKey; index: number } | null = null;
    for (const w of this.ways) {
      const along = dx * w.axis.x + dz * w.axis.z;
      if (along < Math.abs(dx * w.axis.z - dz * w.axis.x)) continue;
      const before = this.litOn(w.key);
      let lit = before;
      while (lit < w.lights.length) {
        const here = w.lights[lit - 1]!;
        if (along < here.along && Math.hypot(x - here.x - 0.5, z - here.z - 0.5) > WAY_REACH) break;
        lit++;
      }
      if (lit === before) continue;
      this.lit.set(w.key, lit);
      if (lit === before + 1) fresh = { key: w.key, index: lit - 1 };
    }
    return fresh;
  }
}

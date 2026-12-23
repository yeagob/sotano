// Where the flocks of friendly creatures stand (docs/design/built/creatures/HABITATS.md): the stories of the giant tree
// once grown, and the cells of the Outer Void's biomes. Pure: every choice is `hash3` of a flock's own seed, so the
// order the player meets the flocks in changes nothing.

import {
  BIOME_HABITATS, characterOf, type BiomeZone, type Character, type HabitatSpec, type Level, type Social,
} from '../content/creatures/habitats';
import { circleRadius } from '../enemies/life';
import { hash3 } from '../core/rng';
import { CANOPY_FLOOR_R, STARS_DISC_R, TREE_STORIES, TRUNK_WALL, type GiantTree } from './tree';
import { BIOME } from './biomes';
import type { Mountains } from './mountains';
import { WORM_DESERT_R, wormDesertDistance } from './worm-desert';

/** A flock as planned: where it gathers, where its members start, and its stops. */
export interface FlockPlan {
  /** Stable in the run: the tree's flocks count up from 0 per story, a biome cell's flock is keyed by its cell. */
  key: string;
  def: string;
  social: Social;
  ch: Character;
  seed: number;
  cx: number; cz: number; r: number;
  /** World y of the standing cell of the flock's floor. */
  y: number;
  stops: [number, number][];
  /** Each member's start: [x, y, z] (feet, cell centre). */
  starts: [number, number, number][];
  /** The box its members keep to (the leash): [x0, z0, x1, z1]. */
  box: [number, number, number, number];
}

/** What the planner may ask of a story. */
export interface StoryProbe {
  cx: number; cz: number;
  /** World y of the story's walking floor, and its highest air cell. */
  fy: number; ceil: number;
  /** Flocks stand within this many blocks of the axis. */
  radius: number;
  /** Stops and slots stay within this many blocks of the axis (default: `radius`; the stars' pads reach far out). */
  reach?: number;
  solid(x: number, y: number, z: number): boolean;
  /** Cells kept clear (the stairs). */
  avoid(x: number, z: number): boolean;
  /** Extra places worth standing on (the star pads), used by the flocks of level `any`. */
  spots?: readonly { x: number; y: number; z: number }[];
}

/** A small stream of numbers in [0, 1) from a seed: hash3 of (seed, n). */
const draw = (seed: number) => { let n = 0; return () => hash3(seed, n++, 0x7ab, 0x3d); };

/** The standing cell of column (x, z) between lo and hi: solid under, two cells of air. `pick` in [0, 1) chooses among
 *  several (the lowest when undefined). */
export function standAt(solid: StoryProbe['solid'], x: number, z: number, lo: number, hi: number, pick?: number): number | null {
  const found: number[] = [];
  for (let y = lo; y <= hi; y++) if (solid(x, y - 1, z) && !solid(x, y, z) && !solid(x, y + 1, z)) found.push(y);
  if (!found.length) return null;
  return pick === undefined ? found[0] : found[Math.floor(pick * found.length)];
}

function levelRange(p: StoryProbe, level: Level): [number, number] {
  if (level === 'floor') return [p.fy, p.fy + 2];
  if (level === 'high') return [p.fy + 5, p.ceil - 2];
  return [p.fy, p.ceil - 2];
}

/** The members a spec asks for, the first of its stream. */
function membersOf(spec: HabitatSpec, u: number): number {
  if (spec.social === 'pair' || spec.social === 'tag') return 2;
  return spec.members[0] + Math.floor(u * (spec.members[1] - spec.members[0] + 1));
}

/** The cells round a file's first stop its members start on, nearest first. */
const START_CELLS: readonly (readonly [number, number])[] = [[0, 0], [0, -1], [-1, 0], [1, 0], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, -2], [-2, 0], [2, 0], [0, 2]];

interface Ground {
  /** The standing y at (x, z) near height `near` (null: no ground there), within `dy`. */
  at(x: number, z: number, near: number, dy: number): number | null;
  /** A fresh place to try: [x, z, y] or null. */
  sample(next: () => number): [number, number, number] | null;
  avoid(x: number, z: number): boolean;
}

/** Lays one flock on `ground`: a circle whose every slot stands, or a leader's stops; null when nothing fits. */
function layFlock(key: string, spec: HabitatSpec, seed: number, ground: Ground, taken: { x: number; z: number; r: number }[], margin: number): FlockPlan | null {
  const ch = characterOf(spec), next = draw(seed), n = membersOf(spec, next());
  const dy = ch.hover > 0 ? 3 : 1;
  for (let tries = 0; tries < 40; tries++) {
    const c = ground.sample(next);
    if (!c) continue;
    const [cx, cz, y] = c;
    if (spec.social === 'circle' || spec.social === 'centre') {
      // a circle round one of them: that one stands at the centre, the others make the ring
      const centred = spec.social === 'centre', ring = centred ? n - 1 : n;
      const level = ch.hover > 0 ? 1 : 0;
      if (centred && (ground.avoid(Math.floor(cx), Math.floor(cz)) || ground.at(Math.floor(cx), Math.floor(cz), y, level) === null)) continue;
      for (let shrink = 1; shrink >= 0.6; shrink -= 0.2) {
        const r = circleRadius(ring, ch.spacing * shrink);
        if (taken.some(t => Math.hypot(t.x - cx, t.z - cz) < t.r + r + 3)) break;
        const a0 = hash3(seed, 0, 1, 0x5107) * Math.PI * 2;
        const starts: [number, number, number][] = centred ? [[cx, y, cz]] : [];
        for (let k = 0; k < ring; k++) {
          const a = a0 + (k * Math.PI * 2) / ring, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
          const sy = ground.avoid(Math.floor(x), Math.floor(z)) ? null : ground.at(Math.floor(x), Math.floor(z), y, level);
          if (sy === null) break;
          starts.push([x, sy, z]);
        }
        if (starts.length < n) continue;
        taken.push({ x: cx, z: cz, r });
        const m = r + margin;
        return { key, def: spec.def, social: spec.social, ch, seed, cx, cz, r, y, stops: [], starts, box: [cx - m, cz - m, cx + m, cz + m] };
      }
      continue;
    }
    // a file's stops, a swarm's or a pair's spots: standable cells on the same level, apart from each other
    const route = spec.social === 'route', swarm = spec.social === 'swarm';
    const want = route ? 3 : swarm ? 4 : 5, reach = route ? 18 : swarm ? 12 : 9;
    const stops: [number, number][] = [[Math.floor(cx), Math.floor(cz)]];
    for (let s = 0; s < 30 && stops.length < want; s++) {
      const a = next() * Math.PI * 2, d = 4 + next() * reach, x = Math.floor(cx + Math.cos(a) * d), z = Math.floor(cz + Math.sin(a) * d);
      if (ground.avoid(x, z) || ground.at(x, z, y, dy) === null) continue;
      if (stops.some(([px, pz]) => Math.hypot(px - x, pz - z) < (route || swarm ? 6 : 3))) continue;
      stops.push([x, z]);
    }
    if (stops.length < Math.min(want, 3)) continue;
    if (taken.some(t => Math.hypot(t.x - cx, t.z - cz) < t.r + 3)) continue;
    const starts: [number, number, number][] = [];
    // the members start on standing cells round the first stop, the leader on it
    for (const [ox, oz] of START_CELLS) {
      if (starts.length >= n) break;
      const sx = Math.floor(cx) + ox, sz = Math.floor(cz) + oz, sy = ground.avoid(sx, sz) ? null : ground.at(sx, sz, y, dy);
      if (sy !== null) starts.push([sx + 0.5, sy, sz + 0.5]);
    }
    if (starts.length < n) continue;
    taken.push({ x: cx, z: cz, r: 2 });
    const xs = stops.map(s => s[0]), zs = stops.map(s => s[1]);
    const box: [number, number, number, number] = [Math.min(...xs) - margin, Math.min(...zs) - margin, Math.max(...xs) + 1 + margin, Math.max(...zs) + 1 + margin];
    // a swarm's members orbit its heart within this spread
    const spread = swarm ? Math.max(1.2, 0.55 * Math.sqrt(n) * ch.spacing) : reach;
    return { key, def: spec.def, social: spec.social, ch, seed, cx: Math.floor(cx) + 0.5, cz: Math.floor(cz) + 0.5, r: spread, y, stops, starts, box };
  }
  return null;
}

/** The flocks of one grown story of the giant tree, from its specs and its own seed. */
export function planStory(specs: readonly HabitatSpec[], probe: StoryProbe, storySeed: number): FlockPlan[] {
  const out: FlockPlan[] = [], taken: { x: number; z: number; r: number }[] = [];
  let index = 0;
  specs.forEach((spec, si) => {
    const count = spec.flocks[0] + Math.floor(hash3(storySeed, si, 0, 0xf10c) * (spec.flocks[1] - spec.flocks[0] + 1));
    const [lo, hi] = levelRange(probe, spec.level);
    for (let f = 0; f < count; f++) {
      const seed = Math.floor(hash3(storySeed, si, f + 1, 0x5eed) * 0x7fffffff);
      const ground: Ground = {
        avoid: (x, z) => probe.avoid(x, z) || Math.hypot(x + 0.5 - probe.cx, z + 0.5 - probe.cz) > (probe.reach ?? probe.radius),
        at: (x, z, near, dy) => standAt(probe.solid, x, z, Math.max(lo, near - dy), Math.min(hi, near + dy)),
        sample: next => {
          const pads = spec.level === 'any' && probe.spots?.length ? probe.spots : null;
          if (pads && next() < 0.7) {
            const s = pads[Math.floor(next() * pads.length)];
            const y = standAt(probe.solid, Math.floor(s.x), Math.floor(s.z), s.y - 1, s.y + 3);
            return y === null ? null : [Math.floor(s.x) + 0.5, Math.floor(s.z) + 0.5, y];
          }
          const a = next() * Math.PI * 2, d = Math.sqrt(next()) * probe.radius;
          const x = Math.floor(probe.cx + Math.cos(a) * d), z = Math.floor(probe.cz + Math.sin(a) * d);
          if (probe.avoid(x, z)) return null;
          const y = standAt(probe.solid, x, z, lo, hi, spec.level === 'any' ? next() : undefined);
          return y === null ? null : [x + 0.5, z + 0.5, y];
        },
      };
      const plan = layFlock(`${index}`, spec, seed, ground, taken, 4);
      if (plan) { out.push(plan); index++; }
    }
  });
  return out;
}

/** What the planner may ask of the Outer Void's ground. */
export interface BiomeTerrain {
  cx: number; cz: number;
  /** World y of the grass. */
  surfaceY: number;
  /** Height of the column above the grass. */
  heightOf(x: number, z: number): number;
  /** The biome of the column: 'void', 'sea', 'desert', 'mountains' or 'ice'. */
  biomeOf(x: number, z: number): string;
  /** Inside the worm's basin, or near the village or the temple: no flock there. */
  kept(x: number, z: number): boolean;
}

/** The side of a biome cell, in blocks. */
export const BIOME_CELL = 44;
/** No flock nearer the tree's axis than this: the biomes' blend ends there (BIOME_R + BIOME_BLEND). */
export const BIOME_LIFE_FROM = 1250;
/** Height above the grass where the foothills' grass gives way to the heights' bare stone. */
const FOREST_TOP = 20, HEIGHTS_FROM = 28;

/** The zone of a column, or null where nothing lives. */
export function zoneAt(t: BiomeTerrain, x: number, z: number): BiomeZone | null {
  if (Math.hypot(x - t.cx, z - t.cz) < BIOME_LIFE_FROM) return null;
  const b = t.biomeOf(x, z);
  if (b === 'void') return null;
  const h = t.heightOf(x, z);
  if (b === 'ice') return 'ice';
  if (h < 0) return null;
  if (b === 'desert') return 'desert';
  if (b === 'mountains') return h <= FOREST_TOP ? 'forest' : h >= HEIGHTS_FROM ? 'heights' : null;
  return null;
}

/** The flock of biome cell (i, j), or null: its zone's chance, rolled on the run's seed. */
export function biomeFlock(t: BiomeTerrain, runSeed: number, i: number, j: number): FlockPlan | null {
  const x = i * BIOME_CELL + 6 + Math.floor(hash3(runSeed, i, j, 0xb1) * (BIOME_CELL - 12));
  const z = j * BIOME_CELL + 6 + Math.floor(hash3(runSeed, i, j, 0xb2) * (BIOME_CELL - 12));
  const zone = zoneAt(t, x, z);
  if (!zone || t.kept(x, z)) return null;
  const table = BIOME_HABITATS[zone];
  if (hash3(runSeed, i, j, 0xb3) >= table.chance) return null;
  const total = table.flocks.reduce((s, f) => s + f.weight, 0);
  let u = hash3(runSeed, i, j, 0xb4) * total, spec = table.flocks[0];
  for (const f of table.flocks) { if (u < f.weight) { spec = f; break; } u -= f.weight; }
  const seed = Math.floor(hash3(runSeed, i, j, 0xb5) * 0x7fffffff);
  const groundY = (gx: number, gz: number) => {
    if (zoneAt(t, gx, gz) !== zone || t.kept(gx, gz)) return null;
    return t.surfaceY + Math.max(0, t.heightOf(gx, gz)) + 1;
  };
  const ground: Ground = {
    avoid: () => false,
    // the Void's slopes rise a block at most between neighbours: any of its ground is walked to
    at: (gx, gz) => groundY(gx, gz),
    sample: next => {
      const sx = x + Math.floor((next() - 0.5) * 8), sz = z + Math.floor((next() - 0.5) * 8), y = groundY(sx, sz);
      return y === null ? null : [sx + 0.5, sz + 0.5, y];
    },
  };
  return layFlock(`b${i},${j}`, spec, seed, ground, [], 8);
}

/** Within this many blocks of a stair's centre no flock stands: the stairs stay clear for the climb. */
const STAIR_CLEAR = 8.5;

/** The probe of grown story `i` of the tree: its floor, its disc, its stairs kept clear, the stars' pads. */
export function storyProbe(t: GiantTree, i: number, solid: StoryProbe['solid']): StoryProbe {
  const s = TREE_STORIES[i], base = t.base, fy = base + s.y0 + (i === 0 ? 0 : 2);
  const radius = s.r > 0 ? s.r - TRUNK_WALL - 1.5 : s.key === 'canopy' ? CANOPY_FLOOR_R - 2 : STARS_DISC_R - 1;
  const stairs = [i, i - 1].filter(k => k >= 0 && k < TREE_STORIES.length - 1).map(k => t.stairAt(k));
  return {
    cx: t.cx + 0.5, cz: t.cz + 0.5, fy, ceil: s.key === 'stars' ? base + s.y0 + s.h - 1 : Math.min(base + s.y0 + s.h - 1, fy + 40), radius,
    reach: s.key === 'stars' ? Infinity : radius,
    solid,
    avoid: (x, z) => stairs.some(([sx, sz]) => Math.hypot(x + 0.5 - sx, z + 0.5 - sz) < STAIR_CLEAR),
    spots: s.key === 'stars' ? t.pads : undefined,
  };
}

const BIOME_NAME: Readonly<Record<number, string>> = { [BIOME.void]: 'void', [BIOME.sea]: 'sea', [BIOME.desert]: 'desert', [BIOME.mountains]: 'mountains', [BIOME.ice]: 'ice' };

/** The Outer Void's ground as the biome flocks need it: no flock in the worm's basin or by the village and the temple. */
export function biomeTerrainOf(m: Mountains): BiomeTerrain {
  return {
    cx: m.cx, cz: m.cz, surfaceY: m.surfaceY,
    heightOf: (x, z) => m.heightOf(x, z),
    biomeOf: (x, z) => BIOME_NAME[m.biomeAt(x, z)] ?? 'void',
    kept: (x, z) => wormDesertDistance(m.cx, m.cz, x, z) < WORM_DESERT_R + 30 || m.biomes.near(x, z, 12),
  };
}

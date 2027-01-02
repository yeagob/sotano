import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { RunRandom } from '../src/core/rng';
import { createDungeonWorld, planDungeon, SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { ARCH_AT, PLAIN_STONES, TRAIL_FROM, TRAIL_TO, WAY_HALF, WayProgress } from '../src/world/guided-ways';
import { FOOT_R, Mountains, PLAIN_R } from '../src/world/mountains';
import { outerSightline } from '../src/world/outer-sightlines';
import { outerLandmarkFactoryForRun } from '../src/world/outer-landmark-content';
import { OUTER_LANDMARK_KEYS } from '../src/world/outer-landmark';

const CX = WORLD_SIZE.sx >> 1, CZ = WORLD_SIZE.sz >> 1;
const make = (seed: number) => { const r = new RunRandom(seed); return new Mountains(r.fork('mountains'), CX, CZ, SURFACE_Y, WORLD_SIZE, outerLandmarkFactoryForRun(r), true); };
const SEEDS = [1, 2, 3, 42, 0xBEEF, 0xC0FFEE];

describe('the signs on the way to the mountains', () => {
  for (const seed of SEEDS) it(`each direction has its stones, its arch and its star stones in place (seed ${seed})`, () => {
    const m = make(seed);
    expect(m.ways.map(w => w.key)).toEqual([...OUTER_LANDMARK_KEYS]);
    for (const w of m.ways) {
      const along = w.lights.map(l => l.along);
      expect(along.slice(0, 4)).toEqual([...PLAIN_STONES, ARCH_AT]);
      expect([...along].sort((a, b) => a - b)).toEqual(along);
      expect(along.filter(a => a > FOOT_R).length).toBeGreaterThan(0);
      for (const l of w.lights) expect(m.block(l.x, SURFACE_Y + l.d, l.z)).toBe(MAT.starstone);
    }
  });

  for (const seed of SEEDS) it(`the chain hands over to the glimmers of the castle with no long gap (seed ${seed})`, () => {
    const m = make(seed);
    for (const w of m.ways) {
      const last = w.lights.at(-1)!, first = outerSightline(m, w.key)!.markers[0]!;
      expect(Math.hypot(first.x - last.x, first.z - last.z), w.key).toBeLessThan(140);
    }
  });

  for (const seed of SEEDS) it(`the way through the arch stays open at body height (seed ${seed})`, () => {
    const m = make(seed);
    for (const { axis } of m.ways) for (let side = -WAY_HALF; side <= WAY_HALF; side++) for (let along = 110; along <= PLAIN_R + 4; along++) {
      const x = CX + axis.x * along - axis.z * side, z = CZ + axis.z * along + axis.x * side, g = SURFACE_Y + m.height(x, z);
      if (PLAIN_STONES.some(s => Math.abs(s - along) <= 1) && Math.abs(side) === WAY_HALF) continue;
      for (let up = 1; up <= 4; up++) expect(m.block(x, g + up, z)).toBe(AIR);
    }
  });

  it('a trail leaves each door of the trunk and fades out on the plain', () => {
    const rr = new RunRandom(0xBEEF), w = createDungeonWorld(rr, planDungeon(rr));
    const worn = (from: number, to: number, ax: number, az: number) => {
      let n = 0;
      for (let along = from; along <= to; along++) for (let side = -6; side <= 6; side++) if (w.get(CX + ax * along - az * side, SURFACE_Y, CZ + az * along + ax * side) !== MAT.grass) n++;
      return n / (to - from + 1);
    };
    for (const [ax, az] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const near = worn(TRAIL_FROM + 4, TRAIL_FROM + 24, ax, az), far = worn(TRAIL_TO - 16, TRAIL_TO, ax, az);
      expect(near).toBeGreaterThan(2.5);
      expect(far).toBeLessThan(near * 0.6);
      expect(worn(TRAIL_TO + 1, PLAIN_STONES[0] - 3, ax, az)).toBe(0);
    }
  });
});

describe('the stones light one by one', () => {
  const m = make(1), way = m.ways[0]!;
  const fresh = () => new WayProgress(m.ways, CX, CZ);

  it('only the first is lit at the tree', () => {
    const p = fresh();
    expect(p.reach(CX, CZ)).toBeNull();
    for (const w of m.ways) expect(p.litOn(w.key)).toBe(1);
  });

  it('reaching one lights the next, once, and only on that way', () => {
    const p = fresh();
    way.lights.slice(0, -1).forEach((l, i) => {
      expect(p.litOn(way.key)).toBe(i + 1);
      expect(p.reach(l.x - way.axis.x * 8, l.z - way.axis.z * 8)).toEqual({ key: way.key, index: i + 1 });
      expect(p.reach(l.x, l.z)).toBeNull();
    });
    expect(p.litOn(m.ways[1]!.key)).toBe(1);
  });

  it('whoever wakes far out finds the next stone lit without a row of chimes, and going back puts nothing out', () => {
    const p = fresh(), at = PLAIN_R + 40;
    expect(p.reach(CX + way.axis.x * at, CZ + way.axis.z * at)).toBeNull();
    expect(p.litOn(way.key)).toBe(5);
    p.reach(CX, CZ);
    expect(p.litOn(way.key)).toBe(5);
  });
});

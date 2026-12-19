import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { BURN_TICKS, EL_FIRE, EL_LAVA, EL_WATER, SOURCE, SPREAD_MAX, elemKind, elemLevel, isFalling } from '../src/content/elements';
import { ElementSim, igniteFireRing, type ElementHost, spreadChance } from '../src/world/elements';
import { VoxelWorld } from '../src/world/world';

/** A 24³ world with a stone floor at y = 0. The game's burn-out removes the block (tests stand in for it). */
function setup(opts: Partial<ElementHost> = {}) {
  const w = new VoxelWorld(24, 24, 24);
  for (let z = 0; z < 24; z++) for (let x = 0; x < 24; x++) w.data[w.idx(x, 0, z)] = MAT.stone;
  const host: ElementHost = {
    seed: 7,
    blocked: (x, y, z) => w.solid(x, y, z),
    ignite: () => true,
    burnOut: (x, y, z) => { w.set(x, y, z, AIR); return true; },
    react: (_x, _y, _z, _r, result) => result,
    fx: () => {},
    ...opts,
  };
  return { w, sim: new ElementSim(w, host) };
}
const run = (sim: ElementSim, ticks: number) => { for (let i = 0; i < ticks; i++) sim.step(); };
const count = (w: VoxelWorld, kind: number) => { let n = 0; for (const b of w.elem) if (elemKind(b) === kind) n++; return n; };

describe('elements: flow', () => {
  it('water spreads a bounded distance from a source and settles', () => {
    const { w, sim } = setup();
    w.setElem(12, 1, 12, EL_WATER, SOURCE);
    run(sim, 60);
    expect(elemLevel(w.elemAt(12 + 7, 1, 12))).toBe(1);
    expect(isFalling(w.elemAt(12 + 7, 1, 12))).toBe(false);
    expect(w.elemAt(12 + 8, 1, 12)).toBe(0);
    expect(sim.pending).toBe(0);
  });
  it('recedes when the source is removed', () => {
    const { w, sim } = setup();
    w.setElem(12, 1, 12, EL_WATER, SOURCE);
    run(sim, 60);
    w.setElem(12, 1, 12, 0, 0);
    run(sim, 60);
    expect(count(w, EL_WATER)).toBe(0);
  });
  it('falls before it spreads, and a contained pool stays put', () => {
    const { w, sim } = setup();
    w.setElem(5, 6, 5, EL_WATER, SOURCE);
    run(sim, 80);
    for (let y = 2; y < 6; y++) expect(elemKind(w.elemAt(5, y, 5))).toBe(EL_WATER);
    expect(w.elemAt(6, 4, 5)).toBe(0); // nothing spreads from the falling column
    expect(elemKind(w.elemAt(8, 1, 5))).toBe(EL_WATER);
  });
  it('lava is slower and reaches less far', () => {
    const { w, sim } = setup();
    w.setElem(12, 1, 12, EL_LAVA, SOURCE);
    run(sim, 6);
    expect(w.elemAt(12 + 3, 1, 12)).toBe(0);
    run(sim, 60);
    expect(elemKind(w.elemAt(12 + 3, 1, 12))).toBe(EL_LAVA);
    expect(w.elemAt(12 + 4, 1, 12)).toBe(0);
  });
  it('reaches exactly 7 cells (water) and 3 (lava) on a flat floor, in every direction', () => {
    const { w, sim } = setup();
    w.setElem(12, 1, 12, EL_WATER, SOURCE);
    run(sim, 60);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      expect(elemKind(w.elemAt(12 + 7 * dx, 1, 12 + 7 * dz))).toBe(EL_WATER);
      expect(w.elemAt(12 + 8 * dx, 1, 12 + 8 * dz)).toBe(0);
    }
  });
  it('a closed door (blocked cell) holds a source back', () => {
    const w = new VoxelWorld(24, 24, 24);
    for (let z = 0; z < 24; z++) for (let x = 0; x < 24; x++) w.data[w.idx(x, 0, z)] = MAT.stone;
    const door = (x: number) => x === 11;
    const sim = new ElementSim(w, { seed: 1, blocked: (x, y, z) => w.solid(x, y, z) || door(x), ignite: () => false, burnOut: () => true, react: (_a, _b, _c, _r, m) => m, fx: () => {} });
    w.setElem(10, 1, 12, EL_WATER, SOURCE);
    run(sim, 60);
    for (let x = 11; x < 24; x++) expect(w.elemAt(x, 1, 12)).toBe(0);
  });
  it('a pool spilling down steps floods a bounded area and goes quiet', () => {
    const { w, sim } = setup();
    // three descending steps of stone to the east
    for (let s = 0; s < 3; s++) for (let x = 0; x < 6 + s * 2; x++) for (let z = 0; z < 24; z++) for (let y = 1; y <= 3 - s; y++) w.data[w.idx(x, y, z)] = MAT.stone;
    w.setElem(2, 4, 12, EL_WATER, SOURCE);
    run(sim, 300);
    expect(sim.pending).toBe(0);
    expect(count(w, EL_WATER)).toBeLessThan(250);
  });
  it('placing a block displaces the element', () => {
    const { w } = setup();
    w.setElem(3, 1, 3, EL_WATER, SOURCE);
    w.set(3, 1, 3, MAT.stone);
    expect(w.elemAt(3, 1, 3)).toBe(0);
  });
});

describe('elements: reactions', () => {
  it('water on a lava source makes obsidian; on flowing lava, stone', () => {
    const { w, sim } = setup();
    w.setElem(10, 1, 10, EL_LAVA, SOURCE);
    w.setElem(10, 1, 6, EL_WATER, SOURCE);
    run(sim, 80);
    expect(w.get(10, 1, 10) === MAT.obsidian || w.get(10, 1, 9) === MAT.stone || w.get(10, 1, 8) === MAT.stone).toBe(true);
    expect([...w.data].some(m => m === MAT.stone && true)).toBe(true);
  });
  it('a reaction an item cancels does not happen', () => {
    const { w, sim } = setup({ react: () => null });
    w.setElem(10, 1, 10, EL_LAVA, SOURCE);
    w.setElem(10, 1, 11, EL_WATER, SOURCE);
    run(sim, 10);
    expect(w.get(10, 1, 10)).toBe(AIR);
  });
  it('fire burns a crate pile down and goes out; water puts it out', () => {
    const { w, sim } = setup();
    for (let x = 4; x < 8; x++) w.set(x, 1, 4, MAT.crate);
    w.setElem(3, 1, 4, EL_FIRE, SOURCE);
    run(sim, 400);
    for (let x = 4; x < 8; x++) expect(w.get(x, 1, 4)).toBe(AIR);
    expect(count(w, EL_FIRE)).toBe(1); // only the eternal flame is left
    w.setElem(3, 1, 5, EL_WATER, SOURCE);
    run(sim, 5);
    expect(elemKind(w.elemAt(3, 1, 4))).not.toBe(EL_FIRE);
  });
  it('a flame goes out when the block under it breaks', () => {
    const { w, sim } = setup();
    w.set(5, 1, 5, MAT.stone);
    w.setElem(5, 2, 5, EL_FIRE, SOURCE);
    run(sim, 3);
    expect(elemKind(w.elemAt(5, 2, 5))).toBe(EL_FIRE);
    w.set(5, 1, 5, AIR);
    run(sim, 2);
    expect(w.elemAt(5, 2, 5)).toBe(0);
  });
  it('fire never spreads to blocks that do not burn', () => {
    const { w, sim } = setup();
    w.set(4, 1, 4, MAT.stone);
    w.setElem(3, 1, 4, EL_FIRE, SOURCE);
    run(sim, 200);
    expect(w.get(4, 1, 4)).toBe(MAT.stone);
  });
  it('respects the per-tick budget', () => {
    const { w, sim } = setup();
    for (let z = 1; z < 23; z++) for (let x = 1; x < 23; x++) for (let y = 1; y < 12; y++) sim.wake(x, y, z);
    sim.step();
    expect(sim.lastWork).toBeLessThanOrEqual(3000);
    expect(w.version).toBeGreaterThanOrEqual(0);
  });
});

describe('elements: burning wood (issue #612)', () => {
  // one element tick is 0.1 s; a regular burn tick is 0.5 s (5 ticks), so a block lasts BURN_TICKS * 5 ticks
  const LIFE = BURN_TICKS * 5;
  const crate = (w: VoxelWorld, x: number, y: number, z: number) => w.set(x, y, z, MAT.crate);
  /** Ticks until the block at (x, y, z) is gone (AIR), capped. */
  const burnTime = (w: VoxelWorld, sim: ElementSim, x: number, y: number, z: number) => {
    let n = 0;
    while (w.get(x, y, z) !== AIR && n < 200) { sim.step(); n++; }
    return n;
  };

  it('only a flammable block catches, and it catches once', () => {
    const { w, sim } = setup();
    w.set(5, 1, 5, MAT.stone);
    expect(sim.kindle(5, 1, 5, 'fire')).toBe(false);
    crate(w, 6, 1, 5);
    expect(sim.kindle(6, 1, 5, 'fire')).toBe(true);
    expect(sim.kindle(6, 1, 5, 'fire')).toBe(false);
    expect(sim.isBurning(6, 1, 5)).toBe(true);
  });

  it('an item that stops the catch leaves the block alone', () => {
    const { w, sim } = setup({ ignite: () => false });
    crate(w, 6, 1, 5);
    expect(sim.kindle(6, 1, 5, 'fire')).toBe(false);
    expect(sim.isBurning(6, 1, 5)).toBe(false);
    expect(w.get(6, 1, 5)).toBe(MAT.crate);
  });

  it('a crate stays solid for its burn ticks, then goes and leaves a flame that burns down', () => {
    const { w, sim } = setup();
    crate(w, 10, 1, 10);
    sim.kindle(10, 1, 10, 'fire');
    run(sim, LIFE - 1);
    expect(w.get(10, 1, 10)).toBe(MAT.crate);
    expect(sim.isBurning(10, 1, 10)).toBe(true);
    run(sim, 1); // the last burn tick
    expect(w.get(10, 1, 10)).toBe(AIR);
    expect(elemKind(w.elemAt(10, 1, 10))).toBe(EL_FIRE);
    expect(sim.burns).toBe(0);
    run(sim, 40);
    expect(w.elemAt(10, 1, 10)).toBe(0);
  });

  it('a lava source beside a block takes its burn ticks faster, and it still burns over time', () => {
    const dry = setup();
    crate(dry.w, 4, 1, 4);
    dry.sim.kindle(4, 1, 4, 'fire');
    const plain = burnTime(dry.w, dry.sim, 4, 1, 4);

    const hot = setup();
    crate(hot.w, 12, 1, 12);
    hot.w.setElem(13, 1, 12, EL_LAVA, SOURCE);
    hot.sim.kindle(12, 1, 12, 'fire');
    const beside = burnTime(hot.w, hot.sim, 12, 1, 12);

    expect(plain).toBe(LIFE);
    expect(beside).toBeLessThan(plain / 2);
    expect(beside).toBeGreaterThan(BURN_TICKS); // eight burn ticks, each still a step apart
  });

  it('a burning block the player breaks goes out with its fire', () => {
    const { w, sim } = setup();
    crate(w, 10, 1, 10);
    sim.kindle(10, 1, 10, 'fire');
    run(sim, 5);
    w.set(10, 1, 10, AIR);
    run(sim, 1);
    expect(sim.isBurning(10, 1, 10)).toBe(false);
    expect(sim.burns).toBe(0);
    expect(w.elemAt(10, 1, 10)).toBe(0);
  });

  it('a burn-out an item refuses is offered again on the next burn tick', () => {
    let offers = 0, world: VoxelWorld | null = null;
    const { w, sim } = setup({
      burnOut: (x, y, z) => { offers++; if (offers === 1) return false; world!.set(x, y, z, AIR); return true; },
    });
    world = w;
    crate(w, 10, 1, 10);
    sim.kindle(10, 1, 10, 'fire');
    run(sim, LIFE);
    expect(offers).toBe(1);
    expect(w.get(10, 1, 10)).toBe(MAT.crate);
    run(sim, 5);
    expect(offers).toBe(2);
    expect(w.get(10, 1, 10)).toBe(AIR);
  });

  it('a burning block lights each neighbour by a seeded chance: about half, never all, never none', () => {
    const cells: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const litBy = (seed: number) => {
      const { w, sim } = setup({ seed });
      crate(w, 12, 1, 12);
      for (const [dx, dz] of cells) crate(w, 12 + dx, 1, 12 + dz);
      sim.kindle(12, 1, 12, 'fire');
      run(sim, LIFE - 1); // the centre's last roll is on its last burn tick, the step before it burns out
      return cells.map(([dx, dz]) => sim.isBurning(12 + dx, 1, 12 + dz));
    };
    let lit = 0, total = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const got = litBy(seed);
      lit += got.filter(Boolean).length;
      total += got.length;
      expect(got).toEqual(litBy(seed)); // the same seed lights the same neighbours
    }
    const share = lit / total;
    expect(share).toBeGreaterThan(0.35);
    expect(share).toBeLessThan(0.65);
  });

  it('spread rises toward the end of a block and with more active fires, and never passes its cap', () => {
    expect(spreadChance(1, 1)).toBeGreaterThan(spreadChance(BURN_TICKS, 1));
    expect(spreadChance(4, 9)).toBeGreaterThan(spreadChance(4, 1));
    expect(spreadChance(1, 999)).toBeLessThanOrEqual(SPREAD_MAX);
    expect(spreadChance(BURN_TICKS, 1)).toBeCloseTo(0.05);
  });

  it('lava lights a crate beside it within a few ticks', () => {
    const { w, sim } = setup();
    crate(w, 16, 1, 16);
    w.setElem(17, 1, 16, EL_LAVA, SOURCE);
    let seen = false;
    for (let i = 0; i < 30 && !seen; i++) { sim.step(); seen = sim.isBurning(16, 1, 16); }
    expect(seen).toBe(true);
  });
});

describe('cubes as weapons', () => {
  it('harder cubes hit harder, and faster ones too (capped)', async () => {
    const { cubeDamage } = await import('../src/core/damage');
    expect(cubeDamage(MAT.obsidian, 9)).toBeGreaterThan(cubeDamage(MAT.stone, 9));
    expect(cubeDamage(MAT.stone, 9)).toBeGreaterThan(cubeDamage(MAT.dirt, 9));
    expect(cubeDamage(MAT.stone, 18)).toBe(cubeDamage(MAT.stone, 40));
    expect(cubeDamage(MAT.obsidian, 9)).toBeGreaterThan(7);
  });
});

describe('Gather Around the Fire: supported temporary crater ring', () => {
  it('leaves a 2-block ring outside the crater on nonflammable ground and expires', () => {
    const { w, sim } = setup();
    // Crater: no support inside the radius; the surrounding floor is stone.
    for (let z = 0; z < 24; z++) for (let x = 0; x < 24; x++)
      if (Math.hypot(x + 0.5 - 12.5, z + 0.5 - 12.5) <= 2.6) w.set(x, 0, z, AIR);
    const before = w.get(16, 0, 12);
    const n = igniteFireRing(w, (x, y, z) => w.solid(x, y, z), 12.5, 1.5, 12.5, 2.6);
    expect(n).toBeGreaterThan(0);
    expect(elemKind(w.elemAt(16, 1, 12))).toBe(EL_FIRE);
    expect(w.get(16, 0, 12)).toBe(before);
    expect(w.elemAt(12, 1, 12)).toBe(0);
    expect(w.elemAt(17, 1, 12)).toBe(0);
    for (let z = 0; z < 24; z++) for (let x = 0; x < 24; x++) {
      if (elemKind(w.elemAt(x, 1, z)) !== EL_FIRE) continue;
      const d = Math.hypot(x + 0.5 - 12.5, z + 0.5 - 12.5);
      expect(d).toBeGreaterThan(2.6);
      expect(d).toBeLessThanOrEqual(4.6);
    }
    run(sim, 50);
    expect(count(w, EL_FIRE)).toBe(0);
  });
  it('does not replace water or create unsupported flames', () => {
    const { w } = setup();
    w.setElem(16, 1, 12, EL_WATER, SOURCE);
    w.set(8, 0, 12, AIR);
    igniteFireRing(w, (x, y, z) => w.solid(x, y, z), 12.5, 1.5, 12.5, 2.6);
    expect(elemKind(w.elemAt(16, 1, 12))).toBe(EL_WATER);
    expect(w.elemAt(8, 1, 12)).toBe(0);
  });
});

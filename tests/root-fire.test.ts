import { describe, expect, it } from 'vitest';
import { CATCH_LEVEL, EL_FIRE, EL_LAVA, SOURCE } from '../src/content/elements';
import { AIR, MAT } from '../src/content/materials';
import { ElementSim } from '../src/world/elements';
import { VoxelWorld } from '../src/world/world';

const advance = (sim: ElementSim, ticks: number) => {
  for (let i = 0; i < ticks; i++) sim.step();
};

function scenario(seed: number) {
  const world = new VoxelWorld(15, 58, 15);
  const sim = new ElementSim(world, {
    seed, blocked: (x, y, z) => world.solid(x, y, z), ignite: () => true,
    burnOut: (x, y, z) => { world.set(x, y, z, AIR); return true; },
    react: (_x, _y, _z, _reaction, material) => material, fx: () => {},
  });
  return { world, sim };
}

describe('local fire on connected green timber (#849)', () => {
  it.each([1, 5, 23, 42, 63, 128, 925, 1079])('does not hollow a root across multiple floors (seed %i)', seed => {
    const { world, sim } = scenario(seed);
    const heights = new Map<number, [number, number, number][]>();
    for (let y = 2; y <= 55; y++) {
      const row: [number, number, number][] = [];
      for (let x = 6; x <= 8; x++) for (let z = 6; z <= 8; z++) {
        world.set(x, y, z, MAT.rootbark);
        row.push([x, y, z]);
      }
      heights.set(y, row);
    }
    world.set(5, 15, 7, MAT.stone);
    world.setElem(5, 16, 7, EL_FIRE, SOURCE);
    advance(sim, 1800);
    expect(world.get(6, 16, 7)).toBe(AIR); // direct fire still destroys what it touches
    const burned = [...heights.values()].flat().filter(p => world.get(...p) === AIR);
    expect(burned.length).toBeLessThanOrEqual(10);
    expect(burned.every(([, y]) => Math.abs(y - 16) < 8)).toBe(true);
    expect(world.get(7, 16, 7)).toBe(MAT.rootbark); // the core doesn't catch through the intact shell
  });

  it('can burn an isolated root explicitly and still passes heat to nearby crates', () => {
    const { world, sim } = scenario(23);
    world.set(5, 0, 5, MAT.stone);
    world.set(5, 1, 5, MAT.root);
    expect(sim.kindle(5, 1, 5, 'fire')).toBe(true);
    advance(sim, 41);
    expect(world.get(5, 1, 5)).toBe(AIR);
    world.set(5, 0, 8, MAT.stone);
    world.set(6, 1, 8, MAT.crate);
    world.setElem(5, 1, 8, EL_FIRE, CATCH_LEVEL);
    advance(sim, 100);
    expect(world.get(6, 1, 8)).toBe(AIR);
  });

  it('lava still burns a green block in direct contact', () => {
    const { world, sim } = scenario(42);
    world.set(5, 1, 5, MAT.rootbark);
    world.setElem(5, 2, 5, EL_LAVA, SOURCE);
    advance(sim, 140);
    expect(world.get(5, 1, 5)).toBe(AIR);
  });
});

describe('tree canopy and weak embers (#849)', () => {
  it('lets an exposed branch spread in some runs without consuming a mixed canopy', () => {
    let seedsWithSpread = 0;
    for (let seed = 0; seed < 64; seed++) {
      const { world, sim } = scenario(seed);
      const boughs: [number, number, number][] = [];
      const leaves: [number, number, number][] = [];
      for (let x = 2; x <= 12; x++) for (let z = 2; z <= 12; z++) {
        const bough = z === 7;
        world.set(x, 8, z, bough ? MAT.bough : (x % 2 ? MAT.youngleaf : MAT.leaves));
        (bough ? boughs : leaves).push([x, 8, z]);
      }
      expect(sim.kindle(7, 8, 7, 'fire')).toBe(true);
      advance(sim, 1000);
      const burns = boughs.concat(leaves).filter(at => world.get(...at) === AIR);
      expect(burns.length).toBeLessThan(12);
      if (burns.length > 1) seedsWithSpread++;
    }
    expect(seedsWithSpread).toBeGreaterThan(0);
    expect(seedsWithSpread).toBeLessThan(64);
  });

  it('a decaying ember does not pass its fire to a neighbouring living root', () => {
    for (let seed = 0; seed < 32; seed++) {
      const { world, sim } = scenario(seed);
      world.set(5, 0, 5, MAT.stone);
      world.set(6, 1, 5, MAT.rootbark);
      world.setElem(5, 1, 5, EL_FIRE, 1);
      advance(sim, 100);
      expect(world.get(6, 1, 5)).toBe(MAT.rootbark);
      expect(sim.isBurning(6, 1, 5)).toBe(false);
    }
  });
});

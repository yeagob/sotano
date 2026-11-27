// Every block type can be broken (owner, 2026-11-28): the surface round the tree and its mountains, the trees of the
// Outer Void and the dungeon's own blocks all break with enough intention. The only blocks that stay unbreakable are
// the ones the design wants fixed (bedrock, the chests, the alembic, the kitchen, heartwood, the sun seal), listed here
// so that a new unbreakable block is a deliberate choice, never a leftover of a formula.
import { describe, expect, it } from 'vitest';
import { AIR, MAT, MATERIALS } from '../src/content/materials';
import { hitsToBreak } from '../src/core/damage';
import { RunRandom } from '../src/core/rng';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { DEPTH, EDGE_R, Mountains } from '../src/world/mountains';
import { VoxelWorld } from '../src/world/world';

/** The block types that stay unbreakable, by design (every other type breaks). */
const UNBREAKABLE = ['alembic', 'bedrock', 'chest', 'chestopen', 'heartwood', 'kitchen', 'sunseal'];

const CX = WORLD_SIZE.sx >> 1, CZ = WORLD_SIZE.sz >> 1;
const make = (seed: number) => new Mountains(new RunRandom(seed).fork('mountains'), CX, CZ, SURFACE_Y, WORLD_SIZE);
const at = (a: number, r: number): [number, number] => [Math.round(CX + Math.cos(a) * r), Math.round(CZ + Math.sin(a) * r)];

/** The breakable block types: every material with finite health (air is not a block to break). */
const BREAKABLE = MATERIALS.filter(m => m.id !== AIR && isFinite(m.hp));

describe('every block type can be broken', () => {
  it('only the designed blocks are unbreakable: the infinite-health types are exactly the list above', () => {
    const infinite = MATERIALS.filter(m => m.id !== AIR && !isFinite(m.hp)).map(m => m.key).sort();
    expect(infinite).toEqual([...UNBREAKABLE].sort());
  });

  it('every breakable type has a finite break time, from one intention to the hardest armour', () => {
    for (const m of BREAKABLE) expect(Number.isFinite(hitsToBreak(1, m)), m.key).toBe(true);
  });

  it('every breakable type, placed in the dungeon, breaks', () => {
    const w = new VoxelWorld(48, 48, 48);
    for (const m of BREAKABLE) {
      w.data[w.idx(5, 5, 5)] = m.id;
      expect(w.breakable(5, 5, 5), m.key).toBe(true);
    }
  });

  it('every breakable type, placed on the surface round the tree (the plain and the mountains), breaks', () => {
    const m = make(0xBEEF);
    const w = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz);
    w.terrain = m;
    const [x, z] = at(1.0, 200);
    for (const b of BREAKABLE) {
      w.set(x, SURFACE_Y - 2, z, b.id);
      expect(w.get(x, SURFACE_Y - 2, z), b.key).toBe(b.id);
      expect(w.breakable(x, SURFACE_Y - 2, z), b.key).toBe(true);
      w.set(x, SURFACE_Y - 2, z, AIR);
    }
  });

  it('every breakable type, placed in the Outer Void, breaks', () => {
    const m = make(0xBEEF);
    const w = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz);
    w.terrain = m;
    const [x, z] = at(2.2, EDGE_R + 60);
    const y = SURFACE_Y + m.height(x, z) - 2;
    for (const b of BREAKABLE) {
      w.set(x, y, z, b.id);
      expect(w.get(x, y, z), b.key).toBe(b.id);
      expect(w.breakable(x, y, z), b.key).toBe(true);
      w.set(x, y, z, AIR);
    }
  });

  it('the surface digs down to its bottom soil layer; below it is air, so a hole there lets the player fall', () => {
    const m = make(0xBEEF);
    const [x, z] = at(1.0, 200);
    const floor = SURFACE_Y - DEPTH;
    expect(m.block(x, floor, z)).not.toBe(AIR);
    expect(m.breakable(x, floor, z)).toBe(true);
    expect(m.breakable(x, floor + 1, z)).toBe(true);
    expect(m.breakable(x, SURFACE_Y, z)).toBe(true);
    expect(m.block(x, floor - 1, z)).toBe(AIR);
    expect(m.breakable(x, floor - 1, z)).toBe(false);
  });

  it('the trees of the Outer Void break (the roots, their trunks and their leaves)', () => {
    const m = make(0xBEEF);
    let trees = 0;
    for (let r = EDGE_R + 12; r < EDGE_R + 160 && trees < 12; r += 3) {
      for (let a = 0; a < Math.PI * 2 && trees < 12; a += 0.02) {
        const [x, z] = at(a, r), top = SURFACE_Y + m.height(x, z);
        for (let y = top + 1; y <= top + 2; y++) {
          const id = m.block(x, y, z);
          if (id === MAT.leaves || id === MAT.log) {
            trees++;
            expect(m.breakable(x, y, z), `tree block ${y - top} above the ground`).toBe(true);
            break;
          }
        }
      }
    }
    expect(trees).toBeGreaterThan(0);
  });
});

// The mountains' exceptions as a plain list (RUN-SAVE §6.2): exported, then imported into a fresh terrain built from the
// same seed, every cell reads the same, including the chunks the fresh terrain had already materialised.

import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { RunRandom } from '../src/core/rng';
import { createDungeonWorld, planDungeon } from '../src/world/floor';
import type { Mountains, TerrainEdit } from '../src/world/mountains';

function terrain(seed: number): Mountains {
  const rr = new RunRandom(seed);
  return createDungeonWorld(rr, planDungeon(rr)).terrain!;
}

/** Cells of the surface outside the dungeon's array (x < 0), each with its top: breaks, placements and restores. */
function editSurface(m: Mountains, seed: number, count: number): [number, number, number][] {
  const rng = new RunRandom(seed).fork('terrain-edits');
  const touched: [number, number, number][] = [];
  for (let n = 0; n < count; n++) {
    const x = -1 - Math.floor(rng.next() * 60), z = Math.floor(rng.next() * 200) - 100;
    const top = m.surfaceY + m.height(x, z);
    const y = top + rng.int(-1, 1);
    const before = m.block(x, y, z);
    const action = rng.int(0, 2);
    if (action === 0) m.except(x, y, z, AIR);
    else if (action === 1) m.except(x, y, z, MAT.dirt, true);
    else m.except(x, y, z, before);
    touched.push([x, y, z]);
  }
  return touched;
}

describe('the mountains\' exceptions as a list', () => {
  it('export, then import into a fresh terrain of the same seed: the list and every cell read the same', { timeout: 60000 }, () => {
    for (const seed of [0xBEEF, 0xC0FFEE, 42]) {
      const live = terrain(seed);
      const touched = editSurface(live, seed, 400);
      const list = live.exportEdits();
      expect(list.length).toBe(live.stats().exceptions);
      expect(list.length).toBeGreaterThan(0);

      const fresh = terrain(seed);
      // materialise the touched chunks first, so the import has to update chunks already in the cache
      for (const [x, y, z] of touched) fresh.block(x, y, z);
      expect(fresh.importEdits(list), `seed ${seed.toString(16)}`).toBe(list.length);
      expect(fresh.exportEdits()).toEqual(list);
      for (const [x, y, z] of touched) expect(fresh.block(x, y, z)).toBe(live.block(x, y, z));
    }
  });

  it('keeps the kind of each exception as it was written (broken, replaced, placed, story)', () => {
    const live = terrain(0xBEEF);
    const x = -7, z = 3, top = live.surfaceY + live.height(x, z);
    live.except(x, top, z, AIR);                 // broken
    live.except(x, top + 1, z, MAT.dirt, true);  // placed
    const list = live.exportEdits();
    const kinds = list.map(e => e.kind).sort();
    expect(kinds).toEqual([1, 3]);
    expect(list.every(e => e.chunk.every(Number.isInteger) && e.li >= 0 && e.li < 4096)).toBe(true);

    const fresh = terrain(0xBEEF);
    const story: TerrainEdit = { chunk: list[0].chunk, li: 5, m: MAT.brick, kind: 5 };
    expect(fresh.importEdits([...list, story])).toBe(list.length + 1);
    expect(fresh.exportEdits().some(e => e.kind === 5 && e.m === MAT.brick && e.li === 5)).toBe(true);
  });

  it('skips a bad entry instead of crashing on it', () => {
    const fresh = terrain(0xBEEF);
    const bad: TerrainEdit[] = [
      { chunk: [0, 0, 0], li: 5000, m: 1, kind: 1 },   // local index out of the chunk
      { chunk: [0, 0, 0], li: 1, m: 300, kind: 1 },    // material out of a byte
      { chunk: [0, 0, 0], li: 1, m: 1, kind: 0 },      // no kind: not an exception
      { chunk: [1e9, 0, 0], li: 1, m: 1, kind: 1 },    // chunk out of range
      { chunk: [0, 0, 0], li: 1.5, m: 1, kind: 1 },    // not an integer
    ];
    expect(fresh.importEdits(bad)).toBe(0);
    expect(fresh.exportEdits()).toEqual([]);
  });
});

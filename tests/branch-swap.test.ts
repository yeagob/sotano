// The duplicate rule of the giant tree's branches (owner's decision on #891, BRANCHES.md): a ball whose practice the player
// already holds gets one random body practice the player does not hold, never the Triple Jump; with none left it empties.
import { describe, expect, it } from 'vitest';
import { ITEMS, ITEM_BY_ID } from '../src/content/items';
import { Rng } from '../src/core/rng';
import { branchSwapCandidates, NEVER_A_BRANCH_SWAP } from '../src/game/branch-gifts';
import { ItemPools, isHandedOut } from '../src/items/pool';
import { BRANCH_PRACTICES } from '../src/world/branches';

describe('a branch ball whose practice is already held', () => {
  it('swaps from the body practices a pool hands out: never the Triple Jump, Walk Slowly or one held or waiting', () => {
    const all = branchSwapCandidates(ITEMS, () => false);
    expect(all.length).toBeGreaterThan(6);
    for (const id of all) {
      const def = ITEM_BY_ID.get(id)!;
      expect(def.tags).toContain('body');
      expect(isHandedOut(def)).toBe(false);
    }
    expect(ITEM_BY_ID.get(NEVER_A_BRANCH_SWAP)?.tags).toContain('body');
    expect(all).not.toContain('triple-jump');
    expect(all).not.toContain('walk-slow');
    // Fartlek held, Child's Pose held: neither comes back, and no practice waiting in another ball is offered twice
    const held = new Set(['fartlek', 'balasana']), waiting = new Set(BRANCH_PRACTICES.filter(id => id !== 'fartlek'));
    const some = branchSwapCandidates(ITEMS, id => held.has(id) || waiting.has(id));
    for (const id of [...held, ...waiting]) expect(some).not.toContain(id);
    expect(some.length).toBeGreaterThan(0);
  });

  it('draws one uniformly on the given stream, takes it from the pools, and never a reserved one', () => {
    const ids = branchSwapCandidates(ITEMS, () => false);
    const pools = new ItemPools(ITEMS);
    const a = pools.drawAmong(ids, new Rng(7)), b = new ItemPools(ITEMS).drawAmong(ids, new Rng(7));
    expect(a).toBeDefined();
    expect(a).toBe(b);
    // taken: the same pools never hand it out again, by this draw or a room's
    for (let k = 0; k < 50; k++) expect(pools.drawAmong([a!], new Rng(k))).toBeUndefined();
    const seen = new Set<string>(), fresh = new ItemPools(ITEMS);
    for (let k = 0; k < ids.length; k++) { const id = fresh.drawAmong(ids, new Rng(k + 1)); expect(seen.has(id!)).toBe(false); seen.add(id!); }
  });

  it('with every candidate held, nothing is drawn: the ball empties', () => {
    expect(branchSwapCandidates(ITEMS, () => true)).toEqual([]);
    expect(new ItemPools(ITEMS).drawAmong([], new Rng(1))).toBeUndefined();
  });
});

describe('the wall practices in the treasure draw (issue #891, generation 62)', () => {
  it('join the treasure pool from generation 62; older generations keep them out of every draw', async () => {
    const { generationPoolItems, WALL_PRACTICES } = await import('../src/content/items/generation-pools');
    const { GEN_VERSION, WALL_PRACTICES_GENERATION, EXTRA_STATIONS_GENERATION } = await import('../src/core/seed');
    expect([GEN_VERSION, WALL_PRACTICES_GENERATION]).toEqual([62, 62]);
    for (const id of WALL_PRACTICES) {
      expect(generationPoolItems(ITEMS, 62).find(i => i.id === id)!.pools).toEqual({ treasure: 1 });
      const old = generationPoolItems(ITEMS, EXTRA_STATIONS_GENERATION).find(i => i.id === id)!;
      expect(old.pools).toEqual({ unlock: 1 });
      expect(isHandedOut(old)).toBe(true);
    }
  });
});

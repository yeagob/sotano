// The duplicate rule of the giant tree's branches (owner's decision on #891, BRANCHES.md): a ball whose practice the player
// already holds gets one random movement practice the player does not hold, never the Triple Jump; with none left it empties.
import { describe, expect, it } from 'vitest';
import { ITEMS, ITEM_BY_ID } from '../src/content/items';
import { Rng } from '../src/core/rng';
import { BRANCH_SWAP_MOVEMENT, branchSwapCandidates, NEVER_A_BRANCH_SWAP } from '../src/game/branch-gifts';
import { ItemPools, isHandedOut } from '../src/items/pool';
import { copyMods } from '../src/items/types';
import { BRANCH_PRACTICES } from '../src/world/branches';

describe('a branch ball whose practice is already held', () => {
  it('swaps only from the movement practices: never breathing, eating, therapy, sleep or any other practice', () => {
    const all = branchSwapCandidates(ITEMS, () => false);
    expect([...all].sort()).toEqual([...BRANCH_SWAP_MOVEMENT].sort());
    expect([...BRANCH_SWAP_MOVEMENT].sort()).toEqual(
      ['balasana', 'double-jump', 'fartlek', 'flow', 'irimi', 'ledge-grab', 'lionsmane', 'wall-jump', 'wall-slide']);
    // each is a Body practice a pool hands out, and changes how the body moves
    const MOVES = new Set(['run', 'moveSpeed', 'dash', 'crouch', 'jump', 'airJumps', 'wallJumps', 'wallSlide', 'ledgeGrab']);
    for (const id of all) {
      const def = ITEM_BY_ID.get(id)!;
      expect(def.tags, id).toContain('body');
      expect(isHandedOut(def), id).toBe(false);
      expect(copyMods(def).some(s => MOVES.has(s.stat)), id).toBe(true);
    }
    // nothing else of the Body path can be drawn: not breathing, eating, therapy, sleep, nor an all-stat practice
    for (const id of ['boxbreathing', 'mindfuleating', 'harahachibu', 'nourishment', 'arttherapy', 'sleephygiene', 'stretch', 'satori', 'grounding', 'exposure', 'tummo'])
      expect(all, id).not.toContain(id);
    for (const def of ITEMS) if (!BRANCH_SWAP_MOVEMENT.includes(def.id)) expect(all).not.toContain(def.id);
    expect(all).not.toContain(NEVER_A_BRANCH_SWAP);
    expect(all).not.toContain('walk-slow');
    // Fartlek held, Child's Pose held: neither comes back, and no practice waiting in another ball is offered twice
    const held = new Set(['fartlek', 'balasana']), waiting = new Set(BRANCH_PRACTICES.filter(id => id !== 'fartlek'));
    const some = branchSwapCandidates(ITEMS, id => held.has(id) || waiting.has(id));
    for (const id of [...held, ...waiting]) expect(some).not.toContain(id);
    expect([...some].sort()).toEqual(['flow', 'lionsmane']);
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
    expect(WALL_PRACTICES_GENERATION).toBe(62);
    expect(GEN_VERSION).toBeGreaterThanOrEqual(WALL_PRACTICES_GENERATION);
    for (const id of WALL_PRACTICES) {
      for (const generation of [WALL_PRACTICES_GENERATION, GEN_VERSION]) {
        expect(generationPoolItems(ITEMS, generation).find(i => i.id === id)!.pools).toEqual({ treasure: 1 });
      }
      const old = generationPoolItems(ITEMS, EXTRA_STATIONS_GENERATION).find(i => i.id === id)!;
      expect(old.pools).toEqual({ unlock: 1 });
      expect(isHandedOut(old)).toBe(true);
    }
  });
});

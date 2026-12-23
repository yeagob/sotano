// The duplicate rule of the giant tree's branches (owner's decision on #891, BRANCHES.md): a ball whose practice the player
// already holds gets one random movement practice the player does not hold, never the Triple Jump; with none left it empties.
import { describe, expect, it } from 'vitest';
import { ITEMS, ITEM_BY_ID, branchMobilityItems, isBranchMobilityId } from '../src/content/items';
import { Rng } from '../src/core/rng';
import { BRANCH_SWAP_MOVEMENT, branchSwapCandidates, NEVER_A_BRANCH_SWAP } from '../src/game/branch-gifts';
import { ItemPools, isHandedOut } from '../src/items/pool';
import { copyMods } from '../src/items/types';
import { BRANCH_PRACTICES } from '../src/world/branches';

describe('a branch ball whose practice is already held', () => {
  it('swaps only from the movement practices: never breathing, eating, therapy, sleep or any other practice', () => {
    const all = branchSwapCandidates(ITEMS, () => false);
    expect([...all].sort()).toEqual(BRANCH_SWAP_MOVEMENT.filter(id => !isBranchMobilityId(id) && id !== 'wall-slide').sort());
    expect(branchSwapCandidates(branchMobilityItems(ITEMS, false, false), () => false).sort()).toEqual([...BRANCH_SWAP_MOVEMENT].sort());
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

describe('the two exclusive wall practices', () => {
  it('belong to their branches only in new runs, retaining old loot in legacy G65', () => {
    for (const id of ['ledge-grab', 'wall-jump']) {
      const current = ITEM_BY_ID.get(id)!;
      expect(current.pools).toEqual({ unlock: 1 });
      expect(current.stackable).toBe(false);
      expect(isHandedOut(current)).toBe(true);
      const legacy = branchMobilityItems(ITEMS, false, false).find(i => i.id === id)!;
      expect(legacy.pools).toEqual({ treasure: 1 });
      expect(legacy.stackable).toBe(true);
      expect(isHandedOut(legacy)).toBe(false);
      expect(new ItemPools(ITEMS).drawAmong([id], new Rng(1))).toBeUndefined();
      expect(new ItemPools(branchMobilityItems(ITEMS, false, false)).drawAmong([id], new Rng(1))).toBe(id);
    }
    expect(ITEM_BY_ID.get('wall-slide')!.pools).toEqual({ unlock: 1 });
    expect(ITEM_BY_ID.get('wall-slide')!.stackable).toBe(false);
    expect(new ItemPools(ITEMS).drawAmong(['wall-slide'], new Rng(1))).toBeUndefined();
    for (const branchOnly of [true, false]) {
      const previous = branchMobilityItems(ITEMS, branchOnly, false);
      expect(previous.find(i => i.id === 'wall-slide')!.stackable).toBe(false);
      expect(new ItemPools(previous).drawAmong(['wall-slide'], new Rng(1))).toBe('wall-slide');
    }
    expect(new ItemPools(ITEMS).drawAmong(['double-jump'], new Rng(1))).toBe('double-jump');
  });
});

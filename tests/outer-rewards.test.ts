import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/content/items';
import { Rng } from '../src/core/rng';
import { outerDrawableItems, validateOuterRewardPickups } from '../src/game/outer-landmark-rewards';
import { ItemPools, isSkyGift } from '../src/items/pool';
import { koalaDeity } from '../src/sky/creatures/deities/koala';
import { encodeRunSnapshot } from '../src/save/run-snapshot';
import { decodeRunSnapshot } from '../src/save/run-snapshot-parse';
import { sampleSnapshot } from './helpers/run-snapshot';

describe('the exterior unique rewards in generation 52', () => {
  it('excludes the new sources even when every ordinary item has been exhausted', () => {
    const fixed = ['thoughtstopping', 'selfefficacy', 'freediving'];
    const deck = outerDrawableItems(ITEMS, true);
    const pools = new ItemPools(deck);
    pools.reserve(Array.from({ length: 300 }, (_, i) => ({ key: String(i), pool: 'treasure' as const })), new Rng(63));
    expect(pools.exportState().reserved.every(([,id])=>!fixed.includes(id))).toBe(true);
    for (const i of ITEMS) pools.remove(i.id);
    const rng = new Rng(7);
    for (let i=0;i<1200;i++) expect(fixed).not.toContain(pools.drawRuntime('treasure', rng));
    const legacy = outerDrawableItems(ITEMS,false);
    expect(legacy).toBe(ITEMS);
    const old = new ItemPools(legacy);
    old.reserve(Array.from({ length: 300 }, (_, i) => ({ key: String(i), pool: 'treasure' as const })), new Rng(63));
    const oldIds = new Set(old.exportState().reserved.map(([, id]) => id));
    expect(oldIds.has('selfefficacy')).toBe(true);
    expect(oldIds.has('thoughtstopping')).toBe(true);
  });

  it('keeps Guarding the Centre as the Koala gift, out of random loot for every version', () => {
    const gift = ITEMS.find(i => i.id === koalaDeity.won.gift);
    expect(gift?.id).toBe('guarding-the-centre');
    expect(gift && isSkyGift(gift)).toBe(true);
    for (const isNewWorld of [false, true]) {
      const pools = new ItemPools(outerDrawableItems(ITEMS, isNewWorld));
      const rng = new Rng(8);
      for (let i = 0; i < 300; i++) expect(pools.drawRuntime('sky', rng)).not.toBe(gift?.id);
    }
  });

  it('accepts one pickup per landmark reward holding its practice, and refuses anything else', () => {
    const s = sampleSnapshot(), p = { ...s.things.pickups[0], type: 'item', item: 'thoughtstopping', outerRewardId: 'ice:thoughtstopping', x: -100 };
    const live = new Map([[p.outerRewardId, p.item]]);
    expect(validateOuterRewardPickups([p], live)).toEqual([p]);
    expect(validateOuterRewardPickups([], live)).toEqual([]);
    expect(validateOuterRewardPickups([p, p], live)).toBeNull();
    expect(validateOuterRewardPickups([{ ...p, item: 'guarding-the-centre' }], live)).toBeNull();
    expect(validateOuterRewardPickups([p], new Map())).toBeNull();
  });

  it('a relocated fixed pickup survives a snapshot in a stable namespace, never duplicated', () => {
    const s = sampleSnapshot(), p = { ...s.things.pickups[0], type:'item', item:'selfefficacy', outerRewardId:'mountain:selfefficacy', x:-100 };
    expect(decodeRunSnapshot(encodeRunSnapshot({ ...s, things:{...s.things,pickups:[p]} }))?.things.pickups).toEqual([p]);
    expect(decodeRunSnapshot(encodeRunSnapshot({ ...s, things:{...s.things,pickups:[p,p]} }))).toBeNull();
  });
});

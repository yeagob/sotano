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

  it('updates only the old pending preview ice pair, retaining its position and no duplicate or auto-spawn', () => {
    const s = sampleSnapshot(), p = { ...s.things.pickups[0], type: 'item',
      item: 'guarding-the-centre', outerRewardId: 'ice:guarding-the-centre', x: -100 };
    const newIce = { ...p, item: 'thoughtstopping', outerRewardId: 'ice:thoughtstopping' };
    const live = new Map([[newIce.outerRewardId, newIce.item]]);

    expect(validateOuterRewardPickups([p], live, 52)).toEqual([newIce]);
    expect(p.item).toBe('guarding-the-centre');
    expect(validateOuterRewardPickups([newIce], live, 52)).toEqual([newIce]);
    expect(validateOuterRewardPickups([], live, 52)).toEqual([]);
    expect(validateOuterRewardPickups([p, newIce], live, 52)).toBeNull();
    expect(validateOuterRewardPickups([{ ...p, item: 'thoughtstopping' }], live, 52)).toBeNull();
    expect(validateOuterRewardPickups([p], live, 51)).toBeNull();
    expect(validateOuterRewardPickups([p], new Map(), 52)).toBeNull();
  });

  it('only moves the untouched preview shoal pickup to the new canonical coastal point', () => {
    const s = sampleSnapshot(), p = { ...s.things.pickups[0], type: 'item',
      item: 'freediving', outerRewardId: 'port:freediving', x: 134.5, y: 120.25, z: 304.5 };
    const from = { x: p.x, y: p.y, z: p.z }, to = { x: 139.5, y: 116.25, z: 304.5 };
    const live = new Map([[p.outerRewardId, p.item]]), newPort = { ...p, ...to };
    const moved = { ...p, y: p.y + 0.125 };
    expect(validateOuterRewardPickups([p], live, 52, { from, to })).toEqual([newPort]);
    expect(validateOuterRewardPickups([newPort], live, 52, { from, to })).toEqual([newPort]);
    expect(validateOuterRewardPickups([moved], live, 52, { from, to })).toEqual([moved]);
    expect(validateOuterRewardPickups([], live, 52, { from, to })).toEqual([]);
    expect(validateOuterRewardPickups([p], live, 51, { from, to })).toEqual([p]);
  });

  it('a relocated fixed pickup survives a snapshot in a stable namespace, never duplicated', () => {
    const s = sampleSnapshot(), p = { ...s.things.pickups[0], type:'item', item:'selfefficacy', outerRewardId:'mountain:selfefficacy', x:-100 };
    expect(decodeRunSnapshot(encodeRunSnapshot({ ...s, things:{...s.things,pickups:[p]} }))?.things.pickups).toEqual([p]);
    expect(decodeRunSnapshot(encodeRunSnapshot({ ...s, things:{...s.things,pickups:[p,p]} }))).toBeNull();
  });
});

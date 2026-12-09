import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/content/items';
import { Rng } from '../src/core/rng';
import { outerDrawableItems, outerSkyGift } from '../src/game/outer-landmark-rewards';
import { ItemPools } from '../src/items/pool';
import { encodeRunSnapshot } from '../src/save/run-snapshot';
import { decodeRunSnapshot } from '../src/save/run-snapshot-parse';
import { sampleSnapshot } from './helpers/run-snapshot';

describe('the exterior unique rewards in generation 52', () => {
  it('excludes the new sources even when every ordinary item has been exhausted', () => {
    const fixed = ['guarding-the-centre', 'selfefficacy', 'freediving'];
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
    expect(old.exportState().reserved.some(([,id])=>id==='selfefficacy')).toBe(true);
  });

  it('Koala still drops a fixed gift after the encounter; other guardians and both legacy versions are untouched', () => {
    expect(outerSkyGift('guarding-the-centre', false)).toBe('guarding-the-centre');
    expect(outerSkyGift('guarding-the-centre', true)).toBe('boxbreathing');
    expect(outerSkyGift('triple-jump', true)).toBe('triple-jump');
    expect(ITEMS.find(i=>i.id==='boxbreathing')?.pools?.treasure).toBe(1);
  });

  it('a relocated fixed pickup survives a snapshot in a stable namespace, never duplicated', () => {
    const s = sampleSnapshot(), p = { ...s.things.pickups[0], type:'item', item:'selfefficacy', outerRewardId:'mountain:selfefficacy', x:-100 };
    expect(decodeRunSnapshot(encodeRunSnapshot({ ...s, things:{...s.things,pickups:[p]} }))?.things.pickups).toEqual([p]);
    expect(decodeRunSnapshot(encodeRunSnapshot({ ...s, things:{...s.things,pickups:[p,p]} }))).toBeNull();
  });
});

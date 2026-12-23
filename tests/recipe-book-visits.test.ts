import { describe, expect, it, vi } from 'vitest';
import { AchievementKeeper } from '../src/game/achievement-keeper';
import { adoptMeta, defaultMeta, loadMeta, parseMeta, resetMeta, type MetaStore } from '../src/game/meta';
import { decodeSave, encodeSave } from '../src/save/file';
import { planImport } from '../src/save/transfer';

function memory(initial: string | null = null) {
  let value = initial;
  return { read: () => value, write: vi.fn((next: string) => { value = next; }) } satisfies MetaStore;
}

describe('first visit to a recipe book (#1223)', () => {
  it('does not imply discovery or completion; only the first actual visit to a given book writes', () => {
    const store = memory(), record = loadMeta(store), keeper = new AchievementKeeper(record, store);
    expect(record.openedRecipeBooks).toBeUndefined();
    keeper.openedRecipeBook('nourishment');
    keeper.openedRecipeBook('nourishment');
    expect(store.write).toHaveBeenCalledTimes(1);
    expect(loadMeta(store)).toEqual({ ...defaultMeta(), openedRecipeBooks: ['nourishment'] });
    keeper.openedRecipeBook('recipes');
    expect(store.write).toHaveBeenCalledTimes(2);
    expect(loadMeta(store).openedRecipeBooks).toEqual(['nourishment', 'recipes']);
  });
  it('combines visits across tabs and retains both on a profile-preserving reset', () => {
    const store = memory(), a = loadMeta(store), b = loadMeta(store);
    new AchievementKeeper(a, store).openedRecipeBook('recipes');
    new AchievementKeeper(b, store).openedRecipeBook('nourishment');
    expect(b.openedRecipeBooks).toEqual(['recipes','nourishment']);
    expect(resetMeta(b,store).openedRecipeBooks).toEqual(b.openedRecipeBooks);
    expect(loadMeta(store).openedRecipeBooks).toEqual(b.openedRecipeBooks);
  });
  it('filters malformed, duplicated or unknown book ids without touching valid progress', () => {
    const old = {...defaultMeta(), roots:{page:3}};
    expect(parseMeta(old)).toEqual(old);
    expect(parseMeta({...old, openedRecipeBooks:'recipes'})).toEqual(old);
    expect(parseMeta({...old, openedRecipeBooks:[true, 'photos','recipes','recipes']})).toEqual({...old, openedRecipeBooks:['recipes']});
  });
  it('never writes in a sandbox or over a newer profile', () => {
    const store=memory(), keeper=new AchievementKeeper(defaultMeta(),store);
    keeper.live=false; keeper.openedRecipeBook('recipes'); expect(store.write).not.toHaveBeenCalled();
    const newer=memory(JSON.stringify({v:99})), k=new AchievementKeeper(loadMeta(newer),newer);
    k.openedRecipeBook('nourishment'); expect(newer.write).not.toHaveBeenCalled();
  });
  it('round-trips the profile-only export and unions it on import without requiring a run', async () => {
    const a=defaultMeta(),store=memory(),destination=defaultMeta();
    new AchievementKeeper(a,store).openedRecipeBook('recipes');
    const decoded=await decodeSave(await encodeSave({meta:a})); if(!decoded.ok) throw new Error('invalid export');
    const plan=planImport(decoded,{meta:{...defaultMeta(),openedRecipeBooks:['nourishment']},photos:{v:1,photos:[]},hasRun:false,runUnderWay:false});
    if(!plan.ok) throw new Error('unexpected refusal');
    expect(plan.run).toBe('none'); adoptMeta(destination,plan.meta);
    expect(new Set(destination.openedRecipeBooks)).toEqual(new Set(['recipes','nourishment']));
    expect(destination.openedRecipeBooks).not.toBe(plan.meta.openedRecipeBooks);
  });
});

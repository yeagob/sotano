import { describe, expect, it } from 'vitest';
import { metBeings } from '../src/game/bestiary';
import { loadMeta, parseMeta, saveMeta, type MetaStore } from '../src/game/meta';
import { seesBody, trulySeen, type SightBody, type SightEyes } from '../src/game/true-sight';

const body = (x: number): SightBody => ({ x, y: 0, z: 0, hw: 0.4, h: 1.8 });
const eyes = (over: Partial<SightEyes> = {}): SightEyes => ({ x: 0, y: 1.6, z: 0, inFrame: () => true, clear: () => true, ...over });
const base = { v: 3, staircase: false, roots: { page: 1 }, achievements: {}, counts: {} };
const memory = (text: string | null = null): MetaStore & { text: string | null } => ({ text, read() { return this.text; }, write(s) { this.text = s; } });

describe('a being is truly seen', () => {
  it('in the frame, near and with a clear line', () => {
    expect(seesBody(eyes(), body(10))).toBe(true);
    expect(seesBody(eyes({ inFrame: () => false }), body(10))).toBe(false);
    expect(seesBody(eyes({ clear: () => false }), body(10))).toBe(false);
    expect(seesBody(eyes(), body(60))).toBe(false);
    expect(seesBody(eyes(), body(60), 96)).toBe(true);
  });

  it('also when only its head shows over a wall', () => {
    expect(seesBody(eyes({ clear: (_x, y) => y > 1.4 }), body(10))).toBe(true);
  });

  it('once, and only for the beings of the bestiary', () => {
    const list = ['listener', 'listener', 'gardener', 'nobody'].map(id => ({ id, body: body(5) }));
    expect(trulySeen(eyes(), list, new Set(['gardener']))).toEqual(['listener']);
  });
});

describe('the record of what was truly seen', () => {
  it('a record from before keeps what it had discovered', () => {
    expect(parseMeta({ ...base, firsts: { bestiary: ['listener'] } }).seen).toEqual(['listener']);
  });

  it('a being counted at the start of a floor stays locked after a reload', () => {
    const store = memory();
    saveMeta({ ...loadMeta(store), firsts: { floors: [], practices: [], bestiary: ['listener'], recipes: [] }, seen: [] }, store);
    const back = loadMeta(store);
    expect(back.firsts?.bestiary).toEqual(['listener']);
    expect(back.seen).toEqual([]);
    expect(metBeings({ sightings: back.seen!, achievements: {} })).toEqual([]);
  });

  it('two tabs keep both sightings', () => {
    const store = memory(JSON.stringify({ ...base, seen: ['listener'] }));
    expect(saveMeta({ ...loadMeta(memory()), seen: ['boundary'] }, store)?.seen).toEqual(['listener', 'boundary']);
  });
});

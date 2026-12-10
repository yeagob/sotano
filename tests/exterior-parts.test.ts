import { describe, expect, it } from 'vitest';
import { PART_BY_ID, exteriorPart } from '../src/content/parts';
import { Rng } from '../src/core/rng';
import { brew, feed, newAlembic } from '../src/game/alembic';
import { createBus } from '../src/game/events';
import { resolve } from '../src/content/recipes';
import { carriedPlain, carriedFrom } from '../src/game/run-carried';

const species = ['ice-giant','mountain-goat','golden-eagle','harbour-ray','harbour-shark'];
describe('exterior creature parts', () => {
  it.each(species)('%s has three different, seeded, saveable and brewable parts', source => {
    const seen = new Set<string>();
    for (let i=0;i<100;i++) {
      const p=exteriorPart(new Rng(i),source)!; seen.add(p.kind);
      expect(PART_BY_ID.get(p.id)).toBe(p);
      expect(carriedFrom(carriedPlain(p))).toBe(p);
    }
    expect([...seen].sort()).toEqual(['flesh','heart','mind']);
    for (const kind of seen) {
      const p=PART_BY_ID.get(`${source}.${kind}`)!;
      const a=newAlembic(); expect(feed(a,p)).toBe('fed');
      const outcome=brew(a,'positive',createBus(),0,0,0);
      expect(outcome.flask).toEqual(resolve([p]));
      expect(outcome.flask?.potion).not.toBe('plain-tonic');
    }
  });
});

import { sampleSnapshot } from './helpers/run-snapshot';
import { encodeRunSnapshot } from '../src/save/run-snapshot';
import { decodeRunSnapshot, parseRunSnapshot } from '../src/save/run-snapshot-parse';
it('persists stable claims and accepts old saves while rejecting duplicate or malformed claims', () => {
  const old=sampleSnapshot();
  expect(parseRunSnapshot(old)).not.toBeNull();
  const saved=sampleSnapshot(); saved.extra.exteriorPartClaims=['harbour-shark:shark:0','mountain-goat:exterior-home:-20,32','ice-giant:guard:3'];
  expect(decodeRunSnapshot(encodeRunSnapshot(saved))?.extra.exteriorPartClaims).toEqual(saved.extra.exteriorPartClaims);
  expect(parseRunSnapshot({...saved,extra:{...saved.extra,exteriorPartClaims:['harbour-shark:shark:0','harbour-shark:shark:0']}})).toBeNull();
  expect(parseRunSnapshot({...saved,extra:{...saved.extra,exteriorPartClaims:['not-a-creature:0']}})).toBeNull();
});

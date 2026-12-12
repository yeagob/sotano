import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { RunRandom } from '../src/core/rng';
import { canReplayGeneration, encodeSeed, GEN_VERSION, OUTER_STATIONS_GENERATION, sharedGeneration, usesWestSea, WEST_SEA_GENERATION } from '../src/core/seed';
import { SURFACE_Y as Y, WORLD_SIZE } from '../src/world/floor';
import { Mountains } from '../src/world/mountains';
import { OUTER_LANDMARK_KEYS, ownOuterLandmarks, stationWidth, type StationAnchor } from '../src/world/outer-landmark';
import { outerLandmarkFactoryForRun } from '../src/world/outer-landmark-content';
import { VoxelWorld } from '../src/world/world';

const gen = OUTER_STATIONS_GENERATION;
function terrain(seed: number, version: number) {
  const r = new RunRandom(seed, version);
  return new Mountains(r.fork('mountains'), WORLD_SIZE.sx >> 1, WORLD_SIZE.sz >> 1, Y, WORLD_SIZE, outerLandmarkFactoryForRun(r), version);
}

describe('native stations in the outer landmarks (#699)', () => {
  it('only opts in the explicitly versioned layout; earlier games and share links retain their generation', () => {
    const seed=encodeSeed(42);
    for(const g of [50,51,52,53,54]){
      expect(canReplayGeneration(g,gen)).toBe(true);
      expect(sharedGeneration(seed,String(g))).toBe(g);
      const t=terrain(42,g),p=t.biomes.outerLandmarks;
      expect(usesWestSea(g)).toBe(g===53||g===54);
      expect(t.biomes.coastAxis).toBe(g===53||g===54?-1:1);
      expect(!!p).toBe(g>=52);
      expect(OUTER_LANDMARK_KEYS.every(zone=> !p?.[zone]?.stations)).toBe(g<54);
    }
    expect(canReplayGeneration(gen,WEST_SEA_GENERATION)).toBe(false);
    expect(usesWestSea(55)).toBe(true);
    expect(usesWestSea(58)).toBe(true);
    expect(sharedGeneration(null,'53')).toBe(GEN_VERSION);
  });

  it('uses dry original alcoves on 32 natural seeds, with identical previous route and reward pins', {timeout:25_000}, () => {
    for(let n=0;n<32;n++){
      const seed=n*76543,a=terrain(seed,WEST_SEA_GENERATION),b=terrain(seed,gen);
      expect(a.biomes.village).toEqual(b.biomes.village);
      expect(a.biomes.temple).toEqual(b.biomes.temple);
      const ids=new Set<string>(), cells=new Set<number>(), world=new VoxelWorld(16, WORLD_SIZE.sy,16);
      for(const zone of OUTER_LANDMARK_KEYS){
        const p=a.biomes.outerLandmarks![zone]!, q=b.biomes.outerLandmarks![zone]!;
        expect(q.entrance).toEqual(p.entrance);
        expect(q.gate).toEqual(p.gate);
        expect(q.chests).toEqual(p.chests);
        expect(q.reward).toEqual(p.reward);
        expect(q.stations?.map(s=>s.kind)).toEqual(['kitchen','laboratory']);
        for(const s of q.stations!){
          ids.add(s.id);
          for(let dx=0;dx<stationWidth(s.kind);dx++){
            const {z,d}=s,x=s.x+dx,sy=Y+d,key=world.damageKey(x,sy,z);
            expect(key).toBeLessThan(0);
            cells.add(key);
            expect(a.block(x,sy,z),s.id).toBe(AIR);
            expect(b.block(x,sy,z),s.id).toBe(s.kind==='laboratory'?MAT.alembic:MAT.kitchen);
            expect(a.block(x,sy-1,z),s.id).not.toBe(AIR);
            expect(b.block(x,sy-1,z),s.id).toBe(a.block(x,sy-1,z));
            expect(b.block(x,sy+1,z),s.id).toBe(AIR);
            expect(b.elemAt(x,sy+1,z),s.id).toBe(0);
          }
        }
      }
      expect(ids.size).toBe(8);
      expect(cells.size).toBe(12);
      const [k,l]=b.biomes.outerLandmarks!.port!.stations!;
      expect(Math.abs(k.x-l.x)).toBeGreaterThan(13);
    }
  });

  it('the solid footprint is the only authored sampler difference from the west-map ancestor', () => {
    const a=terrain(42,WEST_SEA_GENERATION).biomes.outerLandmarks!, b=terrain(42,gen).biomes.outerLandmarks!;
    const expected = new Set<string>();
    for(const zone of OUTER_LANDMARK_KEYS)for(const s of b[zone]!.stations!){
      for(let dx=0;dx<stationWidth(s.kind);dx++) expected.add(`${s.x+dx},${s.d},${s.z}`);
    }
    const changed=new Set<string>();
    for(const zone of OUTER_LANDMARK_KEYS){
      const o=a[zone]!.structure,q=b[zone]!.structure;
      for(let z=o.z0;z<=o.z1;z++)for(let x=o.x0;x<=o.x1;x++)for(let d=o.d0;d<=o.d1;d++){
        if(o.at(x,d,z,0)!==q.at(x,d,z,0)) changed.add(`${x},${d},${z}`);
      }
    }
    expect(changed).toEqual(expected);
  });

  it('rejects overlapping anchors including a laboratory half, and out-of-footprint stations', () => {
    const source=terrain(0,gen).biomes.outerLandmarks!.port!;
    const chest=source.chests[0];
    const overlap: StationAnchor={id:'port:busted-lab',kind:'laboratory',x:chest.x-1,z:chest.z,d:chest.d};
    expect(()=>ownOuterLandmarks({port:{...source,stations:[overlap]}})).toThrow('station footprint');
    expect(()=>ownOuterLandmarks({port:{...source,stations:[{...overlap,x:source.structure.x1}]}})).toThrow('station footprint');
  });
});

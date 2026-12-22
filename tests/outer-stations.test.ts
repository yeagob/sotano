import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { RunRandom } from '../src/core/rng';
import { SURFACE_Y as Y, WORLD_SIZE } from '../src/world/floor';
import { Mountains } from '../src/world/mountains';
import { OUTER_LANDMARK_KEYS, ownOuterLandmarks, stationWidth, type StationAnchor } from '../src/world/outer-landmark';
import { outerLandmarkFactoryForRun } from '../src/world/outer-landmark-content';
import { VoxelWorld } from '../src/world/world';

function terrain(seed: number) {
  const r = new RunRandom(seed);
  return new Mountains(r.fork('mountains'), WORLD_SIZE.sx >> 1, WORLD_SIZE.sz >> 1, Y, WORLD_SIZE, outerLandmarkFactoryForRun(r));
}

describe('native stations in the outer landmarks (#699)', () => {
  it('uses dry alcoves on 32 natural seeds: a kitchen and a laboratory in every landmark', {timeout:25_000}, () => {
    for(let n=0;n<32;n++){
      const seed=n*76543,b=terrain(seed);
      const ids=new Set<string>(), cells=new Set<number>(), world=new VoxelWorld(16, WORLD_SIZE.sy,16);
      for(const zone of OUTER_LANDMARK_KEYS){
        const q=b.biomes.outerLandmarks![zone]!;
        expect(q.stations?.map(s=>s.kind)).toEqual(['kitchen','laboratory']);
        for(const s of q.stations!){
          ids.add(s.id);
          for(let dx=0;dx<stationWidth(s.kind);dx++){
            const {z,d}=s,x=s.x+dx,sy=Y+d,key=world.damageKey(x,sy,z);
            expect(key).toBeLessThan(0);
            cells.add(key);
            expect(b.block(x,sy,z),s.id).toBe(s.kind==='laboratory'?MAT.alembic:MAT.kitchen);
            expect(b.block(x,sy-1,z),s.id).not.toBe(AIR);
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

  it('rejects overlapping anchors including a laboratory half, and out-of-footprint stations', () => {
    const source=terrain(0).biomes.outerLandmarks!.port!;
    const chest=source.chests[0];
    const overlap: StationAnchor={id:'port:busted-lab',kind:'laboratory',x:chest.x-1,z:chest.z,d:chest.d};
    expect(()=>ownOuterLandmarks({port:{...source,stations:[overlap]}})).toThrow('station footprint');
    expect(()=>ownOuterLandmarks({port:{...source,stations:[{...overlap,x:source.structure.x1}]}})).toThrow('station footprint');
  });
});

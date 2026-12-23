import { describe, expect, it } from 'vitest';
import { canReplayGeneration, encodeSeed, GEN_VERSION, sharedGeneration } from '../src/core/seed';
import { mix32 } from '../src/core/seed';
import { RunRandom } from '../src/core/rng';
import { AIR, MAT } from '../src/content/materials';
import { EL_WATER, elemKind } from '../src/content/elements';
import { BIOME, BIOME_BLEND, BIOME_R, Biomes } from '../src/world/biomes';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { Mountains } from '../src/world/mountains';
import { outerLandmarkFactoryForRun } from '../src/world/outer-landmark-content';
import { outerZoneColumn } from '../src/world/outer-zones';

const cx = WORLD_SIZE.sx >> 1, cz = WORLD_SIZE.sz >> 1;
function terrain(seed: number) {
  const r = new RunRandom(seed);
  return new Mountains(r.fork('mountains'), cx, cz, SURFACE_Y, WORLD_SIZE, outerLandmarkFactoryForRun(r));
}

describe('west sea and east mountain', () => {
  it('places the sea west and the mountain east, with a whole semantic blend, across 32 seeds', () => {
    for (let i = 0; i < 32; i++) {
      const now = new Biomes(mix32(i), cx, cz);
      expect(now.village.x).toBeLessThan(cx); expect(now.temple.x).toBeGreaterThan(cx);
      expect(now.kind(now.village.x, now.village.z)).toBe(BIOME.sea);
      expect(now.kind(now.temple.x, now.temple.z)).toBe(BIOME.mountains);
      expect(now.directionOf(BIOME.sea)?.cardinal).toBe('west');
      expect(now.directionOf(BIOME.mountains)?.cardinal).toBe('east');
      expect(now.directionOf(BIOME.ice)?.cardinal).toBe('north');
      expect(now.directionOf(BIOME.desert)?.cardinal).toBe('south');
      expect(now.directionOf(BIOME.void)).toBeUndefined();
      for (let n = 0; n < 16; n++) {
        const a = n * Math.PI / 8;
        const s1 = now.sample(cx + Math.cos(a) * (BIOME_R + BIOME_BLEND / 2), cz + Math.sin(a) * (BIOME_R + BIOME_BLEND / 2));
        expect(Object.values(s1.byKind).reduce((a,b) => a+b, 0)).toBeCloseTo(1);
      }
    }
  });

  it.each([0,42,0xffffffff])('mirrors the actual plans and checks dock, cave volume, chests and roof (seed %i)', seed => {
    const now = terrain(seed);
    const pv = now.biomes.village;
    expect(outerZoneColumn('port',now)).toEqual([pv.x,pv.z]);
    expect(outerZoneColumn('mountains',now)).toEqual([now.biomes.temple.x,now.biomes.temple.z]);
    for (const zone of ['port','mountain'] as const) {
      const b=now.biomes.outerLandmarks![zone]!;
      for(const c of b.chests) expect(now.block(c.x,SURFACE_Y+c.d,c.z)).toBe(MAT.chest);
    }
    const p=now.biomes.outerLandmarks!.port!, m=now.biomes.outerLandmarks!.mountain!;
    expect(p.structure.x0).toBeLessThan(pv.x-40); // oceanward deck and boat, not toward land
    expect(m.entrance.x).toBeLessThan(now.biomes.temple.x);
    expect(now.height(now.biomes.temple.x,now.biomes.temple.z)).toBe(100);
    const r=p.reward!, y=SURFACE_Y+r.d;
    expect(now.block(r.x,y-1,r.z)).toBe(MAT.flagstone);
    expect(now.block(r.x,y,r.z)).toBe(AIR);
    expect(elemKind(now.elemAt(r.x,y,r.z))).toBe(EL_WATER);
    expect(elemKind(now.elemAt(r.x,y,r.z+5))).toBe(EL_WATER);
    expect(now.block(r.x,SURFACE_Y-3,r.z)).not.toBe(AIR); // actual roof prevents a shortcut
    expect(now.block(r.x,SURFACE_Y-3,r.z+6)).toBe(AIR);   // actual opening needs a turn
    expect(now.block(pv.x-50,SURFACE_Y+1,pv.z+5)).toBe(MAT.crate);
    expect(now.block(pv.x-42,SURFACE_Y+1,pv.z+5)).toBe(MAT.raftwood);
    for(const z of [-15,15]) {
      const x=pv.x-45, yy=SURFACE_Y-3;
      expect(now.biomeAt(x,pv.z+z)).toBe(BIOME.sea);
      for (let dx=-1;dx<=1;dx++) for (let dz=-1;dz<=1;dz++) {
        expect(elemKind(now.elemAt(x+dx,yy,pv.z+z+dz))).toBe(EL_WATER);
      }
    }
  });

  it('replays only the current generator, and every seed link opens with it (issue #944)', () => {
    const seed=encodeSeed(42);
    expect(canReplayGeneration(GEN_VERSION)).toBe(true);
    for(const g of [50,52,53,GEN_VERSION-1,GEN_VERSION+1]) expect(canReplayGeneration(g)).toBe(false);
    for(const v of ['50','52','53',String(GEN_VERSION-1),String(GEN_VERSION),'abc',null]) expect(sharedGeneration(seed,v)).toBe(GEN_VERSION);
    expect(sharedGeneration(null,'52')).toBe(GEN_VERSION);
  });
});

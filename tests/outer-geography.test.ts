import { describe, expect, it } from 'vitest';
import { canReplayGeneration, encodeSeed, GEN_VERSION, OUTER_STATIONS_GENERATION, sharedGeneration, WEST_SEA_GENERATION } from '../src/core/seed';
import { mix32 } from '../src/core/seed';
import { RunRandom } from '../src/core/rng';
import { AIR, MAT } from '../src/content/materials';
import { EL_WATER, elemKind } from '../src/content/elements';
import { BIOME, BIOME_BLEND, BIOME_R, Biomes } from '../src/world/biomes';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { Mountains } from '../src/world/mountains';
import { outerLandmarkFactoryForRun, supportsOuterLandmarks } from '../src/world/outer-landmark-content';
import { outerZoneColumn } from '../src/world/outer-zones';

const cx = WORLD_SIZE.sx >> 1, cz = WORLD_SIZE.sz >> 1, gen = WEST_SEA_GENERATION;
const bx = (x: number) => 2 * cx - x;
function terrain(seed: number, version: number) {
  const r = new RunRandom(seed, version);
  return new Mountains(r.fork('mountains'), cx, cz, SURFACE_Y, WORLD_SIZE, outerLandmarkFactoryForRun(r), version);
}

describe('west sea and east mountain, only in generation 53', () => {
  it('switches actual biome identities, semantic blend and integer anchors across 32 seeds', () => {
    for (let i = 0; i < 32; i++) {
      const seed = mix32(i);
      const old = new Biomes(seed, cx, cz, 52), now = new Biomes(seed, cx, cz, gen);
      expect(now.village).toEqual({ x: bx(old.village.x), z: old.village.z });
      expect(now.temple).toEqual({ ...old.temple, x: bx(old.temple.x) });
      expect(now.peaks).toEqual(old.peaks.map(p => ({ ...p, x: bx(p.x) })));
      expect(now.village.x).toBeLessThan(cx); expect(now.temple.x).toBeGreaterThan(cx);
      expect(now.kind(now.village.x, now.village.z)).toBe(BIOME.sea);
      expect(now.kind(now.temple.x, now.temple.z)).toBe(BIOME.mountains);
      expect(old.directionOf(BIOME.sea)?.cardinal).toBe('east');
      expect(now.directionOf(BIOME.sea)?.cardinal).toBe('west');
      expect(now.directionOf(BIOME.mountains)?.cardinal).toBe('east');
      expect(now.directionOf(BIOME.ice)?.cardinal).toBe('north');
      expect(now.directionOf(BIOME.desert)?.cardinal).toBe('south');
      expect(now.directionOf(BIOME.void)).toBeUndefined();
      for (let n = 0; n < 16; n++) {
        const a = n * Math.PI / 8;
        const x = cx + Math.cos(a) * (BIOME_R + BIOME_BLEND / 2);
        const z = cz + Math.sin(a) * (BIOME_R + BIOME_BLEND / 2);
        const s0 = old.sample(x,z), s1 = now.sample(x,z);
        expect(Object.values(s1.byKind).reduce((a,b) => a+b, 0)).toBeCloseTo(1);
        expect(s0.byKind[BIOME.void]).toBeCloseTo(s1.byKind[BIOME.void]);
        expect(s0.byKind[BIOME.sea]).toBeCloseTo(s1.byKind[BIOME.mountains]);
        expect(s0.byKind[BIOME.mountains]).toBeCloseTo(s1.byKind[BIOME.sea]);
        expect(s0.byKind[BIOME.ice]).toBeCloseTo(s1.byKind[BIOME.ice]);
        expect(s0.byKind[BIOME.desert]).toBeCloseTo(s1.byKind[BIOME.desert]);
      }
    }
  });

  it.each([0,42,0xffffffff])('mirrors the actual plans and checks dock, cave volume, chests and roof (seed %i)', seed => {
    const old = terrain(seed,52), now = terrain(seed,gen);
    const pv = now.biomes.village;
    expect(outerZoneColumn('port',now)).toEqual([pv.x,pv.z]);
    expect(outerZoneColumn('mountains',now)).toEqual([now.biomes.temple.x,now.biomes.temple.z]);
    for (const zone of ['port','mountain'] as const) {
      const a=old.biomes.outerLandmarks![zone]!, b=now.biomes.outerLandmarks![zone]!;
      expect(b.entrance).toEqual({...a.entrance,x:bx(a.entrance.x)});
      expect(b.reward).toEqual({...a.reward,x:bx(a.reward!.x)});
      expect(b.chests).toEqual(a.chests.map(c=>({...c,x:bx(c.x)})));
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
    expect(outerZoneColumn('ice',old)).toEqual(outerZoneColumn('ice',now));
    expect(outerZoneColumn('desert',old)).toEqual(outerZoneColumn('desert',now));
    for (const zone of ['desert','ice'] as const) {
      expect(now.biomes.outerLandmarks![zone]!.chests).toEqual(old.biomes.outerLandmarks![zone]!.chests);
      expect(now.biomes.outerLandmarks![zone]!.reward).toEqual(old.biomes.outerLandmarks![zone]!.reward);
    }
  });

  it('routes supported seed links explicitly and never tries a future run with an old generator', () => {
    const seed=encodeSeed(42);
    for(const g of [50,51,52,gen]) expect(canReplayGeneration(g,gen)).toBe(true);
    // the build is GEN_VERSION (issue #891, the square world): every older link starts it, none replays an old world
    for(const g of [50,51,52,gen]) expect(sharedGeneration(seed,String(g))).toBe(GEN_VERSION);
    expect(canReplayGeneration(49,gen)).toBe(false);
    expect(canReplayGeneration(gen+1,gen)).toBe(false);
    expect(canReplayGeneration(gen,52)).toBe(false);
    expect([49,50,51,52,53,54,55,56].map(supportsOuterLandmarks)).toEqual([false,false,false,true,true,true,true,true]);
    expect(canReplayGeneration(gen,OUTER_STATIONS_GENERATION)).toBe(true);
    expect(canReplayGeneration(OUTER_STATIONS_GENERATION,gen)).toBe(false);
    expect(sharedGeneration(seed,null)).toBe(GEN_VERSION);
  });
});

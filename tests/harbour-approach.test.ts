import {describe,expect,it} from 'vitest';
import { Group, type InstancedMesh } from 'three';
import {MAT} from '../src/content/materials';
import {Rng, RunRandom} from '../src/core/rng';
import { CLOUD_SANCTUARIES_GENERATION, PORT_DEEP_DIVE_GENERATION, usesHarbourUpgrade } from '../src/core/seed';
import {Mountains} from '../src/world/mountains';
import {BIOME} from '../src/world/biomes';
import {createPortVillage} from '../src/world/port-village';
import {harbourApproach, SKIFF_POST} from '../src/world/harbour-approach';
import { outerLandmarkFactoryForRun } from '../src/world/outer-landmark-content';
import { OUTER_LANDMARK_KEYS } from '../src/world/outer-landmark';
import {PortFittings, shoreSkiff} from '../src/render/port-fittings';
import {coastSunCorridor,holdCoastalSun,sampleClimate} from '../src/render/outer-climate';
describe('G56 harbour',()=>{
  it.each([1,131,48855,79333,20261210,88340])('finds a natural landing and continuous dry path, seed %s',seed=>{
    const ground=new Mountains(new Rng(seed),0,0,167,{sx:128,sz:128},undefined,54);
    const v=ground.biomes.village;
    const elevation=(u:number)=>ground.heightOf(v.x-u,v.z);
    const old=createPortVillage(0,0,true), plan=harbourApproach(old,elevation);
    const s=plan.structure, first=s.x0;
    expect(elevation(first-1)).toBeGreaterThanOrEqual(0);
    let last=elevation(first-1);
    for(let u=first;u< -38;u++){
      const y=[0,1,2].find(d=>s.at(u,d,0,elevation(u))===MAT.raftwood)!;
      expect(Math.abs(y-last)).toBeLessThanOrEqual(1);
      expect(s.at(u,y+1,0,elevation(u))).toBe(0);
      expect(s.at(u,y+2,0,elevation(u))).toBe(0);
      last=y;
    }
    expect(last).toBe(2); expect(old.structure.x0).toBe(-38);
    expect(plan.chests).toBe(old.chests);expect(plan.reward).toBe(old.reward);
    for(const p of shoreSkiff()) expect(s.at(...p.base,-8)).toBe(p.expected);
  });
  it.each([42, 88340])('inherits the G56 physical approach and rendered skiff in G57, seed %s', seed => {
    const surface = 167;
    const build = (version: number) => {
      const r = new RunRandom(seed, version);
      return new Mountains(r.fork('mountains'), 0, 0, surface, { sx: 128, sz: 128 }, outerLandmarkFactoryForRun(r), version);
    };
    const previous = build(PORT_DEEP_DIVE_GENERATION), sky = build(CLOUD_SANCTUARIES_GENERATION);
    const v = previous.biomes.village;
    expect(sky.biomes.village).toEqual(v);
    expect(sky.biomes.coastAxis).toBe(-1);
    const port = previous.biomes.outerLandmarks!.port!, next = sky.biomes.outerLandmarks!.port!;
    expect(next.structure.x1).toBe(port.structure.x1);
    expect(next.structure.x1).toBeGreaterThan(v.x + 48);
    expect(next.reward).toEqual(port.reward);
    // Compare real sampled terrain rather than calling harbourApproach directly.
    // On the west map canonical negative u is east/inland; every new tread is tested.
    for (let x = v.x + 39; x <= port.structure.x1; x++) {
      const lane = (t: Mountains) => [-2, -1, 0, 1, 2, 3, 4, 5].map(d =>
        [-3, -2, -1, 0, 1, 2, 3].map(dz => t.block(x, surface + d, v.z + dz)));
      const baseline = lane(previous);
      expect(baseline.some(row => row[3] === MAT.raftwood)).toBe(true);
      expect(lane(sky)).toEqual(baseline);
    }
    const skiff = shoreSkiff(), post = v.x - SKIFF_POST;
    expect(sky.block(post, surface + 3, v.z + 2)).toBe(MAT.log);
    const drawCount = (terrain: Mountains, version: number, erasePost = false) => {
      const root = new Group();
      const f = new PortFittings(root, v.x, surface, v.z, (x, y, z) =>
        erasePost && x === post && y === surface + 3 && z === v.z + 2 ? 0 : terrain.block(x, y, z),
        terrain.biomes.coastAxis, usesHarbourUpgrade(version));
      f.update(v.x, v.z, 1);
      const n = (root.children[0] as InstancedMesh).count;
      f.dispose();
      return n;
    };
    const newCount = drawCount(sky, CLOUD_SANCTUARIES_GENERATION);
    expect(newCount).toBe(drawCount(previous, PORT_DEEP_DIVE_GENERATION));
    expect(newCount - drawCount(sky, CLOUD_SANCTUARIES_GENERATION, true)).toBe(skiff.length);

    // G57 changes the Sky only: all other authored landmarks keep their seeded contents.
    for (const id of OUTER_LANDMARK_KEYS) {
      const { structure: a, ...aContent } = previous.biomes.outerLandmarks![id]!;
      const { structure: b, ...bContent } = sky.biomes.outerLandmarks![id]!;
      expect(bContent).toEqual(aContent);
      const mid = aContent.entrance;
      for (const dx of [-5, 0, 5]) for (const dz of [-5, 0, 5]) for (const d of [-2, 0, 2]) {
        expect(sky.block(mid.x + dx, surface + mid.d + d, mid.z + dz))
          .toBe(previous.block(mid.x + dx, surface + mid.d + d, mid.z + dz));
      }
      expect([b.x0, b.x1, b.z0, b.z1]).toEqual([a.x0, a.x1, a.z0, a.z1]);
    }
    for (const legacy of [50, 51, 52, 53, 54, 55]) expect(usesHarbourUpgrade(legacy)).toBe(false);
    // Generation 58 (the top alembic, issue #379) keeps the harbour approach of 57: now true.
    expect(usesHarbourUpgrade(58)).toBe(true);
  });

  it('half sets the sun on the seaward bearing without changing the old sky',()=>{
    const w={[BIOME.void]:0,[BIOME.ice]:0,[BIOME.desert]:0,[BIOME.mountains]:0,[BIOME.sea]:1};
    const b={sea:{x:-1,z:0},desert:undefined,mountains:undefined,ice:undefined};
    const old=sampleClimate(w,b,1,3), sky=sampleClimate(w,b,1,3,undefined,true);
    expect(old.sunY).toBeGreaterThan(old.sunRadius);
    expect(sky.sunX).toBeLessThan(-.99);expect(sky.sunY/sky.sunRadius).toBeLessThan(.03);
  });
  it.each([1244,1290,1325])('starts high well before the biome belt and descends monotonically to port %s', port=>{
    const coast={x:-1,z:0};
    const b={sea:coast,desert:undefined,mountains:undefined,ice:undefined};
    let previous=Math.PI/2, heading=0;
    for(let d=0;d<=port+20;d++){
      const c=Math.max(0,Math.min(1,(d-1150)/100));
      const f=sampleClimate({[BIOME.void]:1-c,[BIOME.ice]:0,[BIOME.desert]:0,[BIOME.mountains]:0,[BIOME.sea]:c},b,1,3,undefined,true);
      holdCoastalSun(f,coast,d,0,port,1);
      const angle=Math.asin(Math.min(1,f.sunY));
      expect(previous-angle).toBeGreaterThanOrEqual(-1e-8);
      expect(previous-angle).toBeLessThan(0.004);
      expect(f.sunX).toBeLessThanOrEqual(1e-8);expect(f.sunZ).toBe(heading);
      if(d<360) expect(f.sunVisibility).toBe(0);
      if(d===430) {expect(f.sunVisibility).toBe(1);expect(angle).toBeCloseTo(Math.PI/2);}
      if(d===900) {expect(f.sunVisibility).toBe(1);expect(angle).toBeGreaterThan(0.2);expect(angle).toBeLessThan(0.8);}
      if(d===port) expect(f.sunY).toBeCloseTo(0.002,4);
      previous=angle;
    }
  });
  it('does not light the tree centre, submerged paths, mountain or desert',()=>{
    for (const [along,across] of [[0,0],[-1000,0],[0,1200]]) expect(coastSunCorridor(along,across)).toBe(0);
    const neutral={[BIOME.void]:1,[BIOME.ice]:0,[BIOME.desert]:0,[BIOME.mountains]:0,[BIOME.sea]:0};
    const coast={x:-1,z:0}, b={sea:coast,desert:undefined,mountains:undefined,ice:undefined};
    const f=sampleClimate(neutral,b,0,0,undefined,true);
    holdCoastalSun(f,coast,1100,0,1300,0);
    expect(f.sunVisibility).toBe(0);
  });

});

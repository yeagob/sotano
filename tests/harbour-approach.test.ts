import {describe,expect,it} from 'vitest';
import {MAT} from '../src/content/materials';
import {Rng} from '../src/core/rng';
import {Mountains} from '../src/world/mountains';
import {BIOME} from '../src/world/biomes';
import {createPortVillage} from '../src/world/port-village';
import {harbourApproach} from '../src/world/harbour-approach';
import {shoreSkiff} from '../src/render/port-fittings';
import {sampleClimate} from '../src/render/outer-climate';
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
  it('half sets the sun on the seaward bearing without changing the old sky',()=>{
    const w={[BIOME.void]:0,[BIOME.ice]:0,[BIOME.desert]:0,[BIOME.mountains]:0,[BIOME.sea]:1};
    const b={sea:{x:-1,z:0},desert:undefined,mountains:undefined,ice:undefined};
    const old=sampleClimate(w,b,1,3), sky=sampleClimate(w,b,1,3,undefined,true);
    expect(old.sunY).toBeGreaterThan(old.sunRadius);
    expect(sky.sunX).toBeLessThan(-.99);expect(sky.sunY/sky.sunRadius).toBeLessThan(.03);
  });
});

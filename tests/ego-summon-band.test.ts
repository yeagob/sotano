import { describe, expect, it } from 'vitest';
import { EgoCaveWorld } from '../src/ego/cave-world';
import { EGO_ARENA, egoCaveSafe } from '../src/world/ego-cave';
import { SeparationEncounter } from '../src/ego/separation-encounter';
import { EGO_SUMMON_CAP, EGO_SUMMON_CADENCE, egoSummonBand } from '../src/ego/summon-band';

function floor(seed:number){
  const world=new EgoCaveWorld(seed);
  return {solid:world.solid.bind(world),unsafe:(x:number,z:number)=>!egoCaveSafe(seed,x,z)};
}
describe('Ego summoning bands',()=>{
  it('starts on both sides of the visible front, then reaches all quadrants without stacking',()=>{
    const world=floor(19), p={x:0,z:1000}, forward={x:0,z:1};
    const first=egoSummonBand(world,p,forward,0,[],2);
    expect(first).toHaveLength(2);
    expect(first.every(s=>s.z>p.z+6 && Math.abs(s.x)<5)).toBe(true);
    expect(first[0].x).toBeLessThan(0);
    expect(first[1].x).toBeGreaterThan(0);
    const spots=[...first];
    for(let i=1;i<6;i++)spots.push(...egoSummonBand(world,p,forward,i,spots,2));
    expect(spots).toHaveLength(12);
    expect(spots.some(s=>s.x<-7)).toBe(true);
    expect(spots.some(s=>s.x>7)).toBe(true);
    expect(spots.some(s=>s.z<994)).toBe(true);
    for(let i=0;i<spots.length;i++){
      expect(Math.hypot(spots[i].x-p.x,spots[i].z-p.z)).toBeGreaterThan(5.3);
      for(const o of spots.slice(0,i))expect(Math.hypot(spots[i].x-o.x,spots[i].z-o.z)).toBeGreaterThanOrEqual(2.7);
    }
  });
  it('summons on supported ground even beside either wall and the back cap',()=>{
    for(const seed of [0,19,100])for(const x of [-17,17]){
      const world=floor(seed), spots=egoSummonBand(world,{x,z:1022},{x:0,z:1},0,[],2);
      expect(spots).toHaveLength(2);
      for(const s of spots){
        expect(Math.abs(s.x)).toBeLessThan(EGO_ARENA.halfWidth);
        expect(world.solid(s.x,s.y-1,s.z)).toBe(true);
        expect(world.solid(s.x,s.y,s.z)).toBe(false);
        expect(world.unsafe(s.x,s.z)).toBe(false);
      }
    }
  });
  it('trickles to twenty, tops up any vacant slot, and stops on a positive brake',()=>{
    const encounter=new SeparationEncounter();
    expect(encounter.reinforcementCount(0,20)).toBe(2);
    expect(encounter.reinforcementCount(2,18)).toBe(0);
    encounter.step(EGO_SUMMON_CADENCE+.01);
    expect(encounter.reinforcementCount(EGO_SUMMON_CAP-1,1)).toBe(1);
    encounter.step(EGO_SUMMON_CADENCE+.01);
    expect(encounter.reinforcementCount(EGO_SUMMON_CAP,2)).toBe(0);
    encounter.phase='recoil';
    expect(encounter.reinforcementCount(0,20)).toBe(0);
  });
});

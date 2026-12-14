import { describe, expect, it } from 'vitest';
import { AIR, MAT, MATERIALS } from '../src/content/materials';
import { FootstepPace, footstepFamily, footstepUnder } from '../src/audio/footsteps';
import type { Body } from '../src/physics/voxel-collide';

const body: Body = { x: 0.9, y: 1, z: 0.9, vx: 0, vy: 0, vz: 0, hw: .3, h: 1.8, onGround: true };

describe('the ground under the footstep', () => {
  it('covers the entire material catalogue with seven non-null families for solid materials', () => {
    expect(footstepFamily(AIR)).toBeNull();
    const families = new Set(MATERIALS.filter(m => m.id !== AIR).map(m => footstepFamily(m.id)));
    expect([...families].sort()).toEqual(['cloud', 'earth', 'ice', 'metal', 'stone', 'vegetation', 'wood']);
    for (const [family, names] of Object.entries({ stone:['brick','bedrock','ore','deepstone'], earth:['dirt','loam','sand'], vegetation:['grass','leaves','cavemoss'], wood:['log','bamboo','root','skywood','raftwood'], ice:['ice'], cloud:['cloud','mist'], metal:['goldframe','solarglass','diamond'] }))
      for (const name of names) expect(footstepFamily(MAT[name])).toBe(family);
  });
  it('looks only once at the centre, or at most four footprint corners if straddling a gap', () => {
    let n=0;
    expect(footstepUnder({get:()=>{n++;return MAT.ice;}},body)).toBe('ice'); expect(n).toBe(1);
    n=0;
    expect(footstepUnder({get:(x,_y,z)=>{n++;return x===1&&z===1?MAT.cloud:AIR;}},body)).toBe('cloud'); expect(n).toBeLessThanOrEqual(5);
    n=0;
    expect(footstepUnder({get:()=>{n++;return AIR;}},body)).toBeNull(); expect(n).toBe(5);
  });
});

describe('steps follow actual grounded distance, not time', () => {
  it('walk speed and frame rate only change cadence, not distance per step', () => {
    for (const dt of [1/30, 1/60, 1/120]) {
      const p=new FootstepPace(); let n=0;
      for (let t=0;t<3;t+=dt) if(p.update(dt,2*dt,0,true))n++;
      expect(n).toBeGreaterThanOrEqual(4); expect(n).toBeLessThanOrEqual(5);
    }
  });
  it('does not make footsteps when disabled, idle, airborne, or teleported', () => {
    const p=new FootstepPace();
    for(let i=0;i<100;i++) expect(p.update(.016,0,0,true)).toBe(false);
    for(let i=0;i<100;i++) expect(p.update(.016,.06,0,false)).toBe(false);
    expect(p.update(.016,100,0,true)).toBe(false);
    expect(p.update(.016,.03,0,true)).toBe(false);
  });
  it('bounds the maximum rate even at boosted speed', () => {
    const p=new FootstepPace(); let n=0;
    for(let i=0;i<600;i++) if(p.update(1/60,.4,0,true))n++;
    expect(n).toBeLessThanOrEqual(34);
  });
});

import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { PORT_DIVE, portApneaCell } from '../src/world/port-apnea';
import { createPortVillage } from '../src/world/port-village';

describe('the west harbour anchor and submerged route',()=> {
  it('only changes materials below sea, never opens a dry chamber or moves the reward',()=>{
    for(let d=-10;d<=0;d++)for(let u=30;u<=44;u++)for(let w=0;w<=18;w++){
      const before=portApneaCell(u,d,w);
      const west=portApneaCell(u,d,w,true);
      if(before<=0)expect(west).toBe(before);else expect(west).toBeGreaterThan(0);
    }
    const before=createPortVillage(1300,50),west=createPortVillage(1300,50,{westCoast:true});
    expect(west.reward).toEqual(before.reward);
    expect(west.chests).toEqual(before.chests);
  });

  it('has a legible pale anchor with an open eye, mounting, and a connected dry pier approach',()=>{
    const s=createPortVillage(0,0,{westCoast:true}).structure;
    const {u,w}=PORT_DIVE;
    const block=(x:number,y:number,z:number)=>s.at(x,y,z,-8);
    expect(block(u+2,3,w)).toBe(MAT.slate);
    expect(block(u+2,8,w+1)).toBe(MAT.palestone);
    expect(block(u+2,9,w+1)).toBe(MAT.palestone);
    expect(block(u+2,8,w)).toBe(-1); // visible open eye
    for(const z of [-2,2])expect(block(u+2,6,w+z)).toBe(MAT.palestone);
    for(let z=2;z<=w;z++){
      expect(block(u-2,2,z)).toBeGreaterThan(0);
      expect(block(u-2,3,z)).toBeLessThanOrEqual(AIR);
      expect(block(u-2,4,z)).toBeLessThanOrEqual(AIR);
    }
    expect(block(u,2,w)).toBe(AIR); // actual dive aperture at the reward's axis
    expect(block(u,3,w)).toBeLessThanOrEqual(AIR);
  });
});

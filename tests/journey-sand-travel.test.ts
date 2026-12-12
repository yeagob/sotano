import { describe, expect, it } from 'vitest';
import type { Body } from '../src/physics/voxel-collide';
import { DUNE_CREST_APEX, DUNE_CREST_SPEED, DuneStride, type DuneFooting } from '../src/physics/sand-travel';
import { JUMP_V } from '../src/physics/jump';
import { MAT, AIR } from '../src/content/materials';
import { ITEM_BY_ID } from '../src/content/items';
import { isSecretGift } from '../src/items/pool';
import { outerPracticeAnchors, JOURNEY_ANCHOR, JOURNEY_ID } from '../src/world/outer-landmark';
import { createDesertCastle } from '../src/world/desert-castle';

const b = (x=0.62, y=0, z=0.5): Body => ({ x,y,z, hw:0.3,h:1.8,vx:4.6,vy:0,vz:0,onGround:true });
const DT=1/60, DX=4.6*DT;
function land(p:Body, m:NonNullable<ReturnType<DuneStride['move']>>) {
  if(m.kind!=='crest') Object.assign(p,{ x:m.x,y:m.y,z:m.z });
}
function terrain(sand:DuneFooting['sand'], placed:DuneFooting['sand']=()=>false, fence:DuneFooting['sand']=()=>false):DuneFooting {
  return { sand:(x,y,z)=>sand(x,y,z)||placed(x,y,z), dune:sand, blocked:(x,y,z)=>sand(x,y,z)||placed(x,y,z)||fence(x,y,z) };
}
const flat = (_x:number,y:number) => y===-1;
const small = (x:number,y:number) => flat(x,y) || (x===1 && y===0);

describe('Journey sand locomotion',()=>{
  it('moves exactly twice a native walk step without storing faster velocity',()=>{
    const p=b(), s=new DuneStride();
    const m=s.move(p,DX,0,DT,terrain(flat));
    expect(m?.kind).toBe('slide');
    if(m) land(p,m);
    expect(p.x).toBeCloseTo(.62+DX*2,9);
    expect(p.vx).toBe(4.6);
    expect(p.vy).toBe(0);
    expect(s.move(p,0,0,DT,terrain(flat))).toBeNull();
    expect(s.move(p,DX,0,DT,terrain(()=>false))).toBeNull();
  });
  it('steps one natural cell; cannot step up a roof, a tall dune, a diamond wall, or placed sand',()=>{
    const s=new DuneStride();
    expect(s.move(b(),DX,0,DT,terrain(small))).toMatchObject({kind:'step',y:1});
    expect(s.move(b(),DX,0,DT,terrain(small,undefined,(x,y)=>x===1&&y===2))).toBeNull();
    expect(s.move(b(),DX,0,DT,terrain((x,y)=>small(x,y)||x===1&&y===1))).toBeNull();
    expect(s.move(b(),DX,0,DT,terrain(flat,undefined,(x,y)=>x===1&&y===0))).toBeNull();
    expect(s.move(b(),DX,0,DT,terrain(flat,(x,y)=>x===1&&y===0))).toBeNull();
  });
  it('never floats between sand banks, even when both ends have solid support',()=>{
    const s=new DuneStride();
    expect(s.move(b(0.5),1,0,DT,terrain((x,y)=>y===-1&&x!==1))).toBeNull();
    expect(s.move(b(),DX,0,DT,terrain(flat,undefined,(x,y)=>x===1&&y===0))).toBeNull();
  });
  function crest(t:DuneFooting, dx=DX, start=b()) {
    const s=new DuneStride();
    const m=s.move(start,dx,0,DT,t);
    if(!m || m.kind!=='step') return [false,false];
    land(start,m);
    for(let i=0;i<80;i++){
      const move=s.move(start,dx,0,DT,t);
      if(!move) return [true,false];
      if(move.kind==='crest'){
        start.onGround=false; return [true,true,s.move(start,dx,0,DT,t)];
      }
      land(start,move);
    }
    return [true,false];
  }
  it('pops only after a recent, fast natural uphill glide; no climb, fluid, roof, gap or repeat in the air',()=>{
    expect(crest(terrain(small))).toEqual([true,true,null]);
    expect(DUNE_CREST_SPEED).toBeLessThan(JUMP_V);
    expect(DUNE_CREST_APEX).toBeLessThan(0.4);
    expect(crest(terrain((x,y)=>small(x,y)&&x<2))).toEqual([true,false]);
    expect(crest(terrain(small),.05,b(.65))).toEqual([true,false]);
    expect(crest(terrain(small,undefined,(x,y)=>x===2&&y===3))).toEqual([true,false]);
    const s=new DuneStride();
    expect(s.move(b(2.23,1),DX,0,DT,terrain(small))).toBeNull(); // appearing at a lip is not a crest
  });
  it('reserves one authored castle pickup, never in the same cell as a chest or in a random pool',()=>{
    const item=ITEM_BY_ID.get(JOURNEY_ID)!;
    expect(item.name).toBe('Journey');
    expect(item.pools).toEqual({secret:1});
    expect(isSecretGift(item)).toBe(true);
    for(const seed of [0,42,0xbeef]){
      const plan=createDesertCastle(seed,0,0), a=plan.reward;
      expect([...outerPracticeAnchors({desert:plan})]).toEqual([a]);
      expect(a).toMatchObject({id:JOURNEY_ANCHOR,item:JOURNEY_ID});
      expect(plan.chests.length).toBe(12);
      expect(plan.chests.some(c=>c.x===a.x&&c.z===a.z)).toBe(false);
      expect(plan.structure.at(a.x,a.d-1,a.z,-2)).toBe(MAT.diamond);
      expect(plan.structure.at(a.x,a.d,a.z,-2)).toBe(AIR);
      expect(plan.structure.at(a.x,a.d+1,a.z,-2)).toBe(AIR);
    }
  });
});

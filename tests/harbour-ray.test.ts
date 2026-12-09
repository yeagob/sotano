import { describe, expect, it } from 'vitest';
import { HarbourReef, saltwater, type ReefHost } from '../src/game/harbour-ray';
import { BIOME } from '../src/world/biomes';
import type { Enemy } from '../src/enemies/types';

describe('the harbour ray', () => {
  it('only admits natural open saltwater above the sea bed', () => {
    const t={surfaceY:80, biomeAt:()=>BIOME.sea as number, height:()=>-7};
    const yes=()=>true;
    expect(saltwater(t,yes,40,78.2,15)).toBe(true);
    for(const y of [81,73,3]) { expect(saltwater(t,yes,40,y,15)).toBe(false); }
    expect(saltwater(t,()=>false,40,78,15)).toBe(false);
    for(const biome of [BIOME.void,BIOME.ice,BIOME.desert,BIOME.mountains]) {
      expect(saltwater({...t,biomeAt:()=>biome},yes,40,78,15)).toBe(false);
    }
  });
  const rig=() => {
    let actor:Enemy, hits=0, tells=0, probes=0, spawns=0, removes=0;
    const wet:ReefHost['wet']=(x,y,_z)=>{ probes++; return x>31 && y<1 && y>-6; };
    const reef=new HarbourReef(0,0,0,{
      wet,
      spawn: pos => { spawns++; return actor={body:{...pos,h:0.38,hw:0.55},alive:true,faction:'neutral',scale:1} as Enemy; },
      remove:()=>{removes++;}, touch:()=>{hits++;}, warn:()=>{tells++;},
    });
    const swim=(x:number,y:number,z:number,seconds:number)=>{for(let n=0;n<Math.ceil(seconds*60);n++) {reef.update(1/60,{x,y,z},1.7);} };
    return {reef,swim,result:()=>({actor,hits,tells,probes,spawns,removes})};
  };
  it('does no terrain sampling on land far from the reefs; no hit on dock or just wading',()=>{
    const r=rig(); r.swim(0,0,0,20); expect(r.result().probes).toBe(0);
    r.swim(45,2,-15,6); r.swim(45,0,-15,4);
    expect(r.result().spawns).toBe(1); expect(r.result().hits).toBe(0); expect(r.result().tells).toBe(0);
  });
  it('telegraphs then charges a submerged player; damage/retreat and encounter cleanup do not release loot',()=>{
    const r=rig(); r.swim(46,-3.3,-15,0.5);
    expect(r.result().tells).toBe(1); expect(r.result().hits).toBe(0);
    r.swim(46,-3.3,-15,0.7); expect(r.result().hits).toBe(1);
    r.result().actor.hidden=true; r.swim(46,-3.3,-15,8);
    expect(r.result().spawns).toBe(1); expect(r.result().removes).toBe(1);
  });
  it('restores spent home IDs, including a retreat saved before its next simulation step',()=>{
    const r=rig(); r.swim(46,-3.3,-15,0.5); r.result().actor.hidden=true;
    expect(r.reef.snapshot()).toEqual([0]);
    const next=rig(); next.reef.restore([0,0,'1',22,-3]);
    next.swim(46,-3,-15,2); expect(next.result().spawns).toBe(0);
    next.swim(46,-3,15,2); expect(next.result().spawns).toBe(1);
    expect(next.reef.snapshot()).toEqual([0]);
    next.reef.restore(undefined); expect(next.reef.snapshot()).toEqual([]);
  });
  it('sheds the active actor at distance and never follows a swimmer onto dry ground',()=>{
    const r=rig(); r.swim(45,-3,-15,1); r.swim(30,-3,-15,5);
    expect(r.result().actor.body.x).toBeGreaterThan(31.55);
    r.swim(1,2,-15,2); expect(r.result().removes).toBe(1);
    r.swim(45,-3,-15,2); expect(r.result().spawns).toBe(2);
    r.reef.clear(); expect(r.result().removes).toBe(2);
  });
});

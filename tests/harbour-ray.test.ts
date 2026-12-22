import { describe, expect, it } from 'vitest';
import { HARBOUR_RAY, HarbourReef, saltwater, type ReefHost } from '../src/game/harbour-ray';
import { BIOME } from '../src/world/biomes';
import { TX, type Enemy, type ModelPart } from '../src/enemies/types';

describe('the harbour ray', () => {
  const part = (name: string) => HARBOUR_RAY.model.find(p => p.name === name)!;
  const min = (p: ModelPart, axis: 0|1|2) => p.pos[axis] - p.size[axis] / 2;
  const max = (p: ModelPart, axis: 0|1|2) => p.pos[axis] + p.size[axis] / 2;

  it('seats both exposed eye lenses wholly on the crown without any coplanar visible faces', () => {
    const crown=part('ray-crown'), eyes=HARBOUR_RAY.model.filter(p=>p.name==='tell');
    expect(eyes).toHaveLength(2);
    for(const eye of eyes) {
      expect(eye.glow).toBe(true);
      expect(min(eye,1)).toBe(max(crown,1));
      expect(max(eye,1)-max(crown,1)).toBe(TX);
      for(const axis of [0,2] as const) {
        expect(min(eye,axis)).toBeGreaterThan(min(crown,axis));
        expect(max(eye,axis)).toBeLessThan(max(crown,axis));
      }
    }
  });

  it('joins the tail visibly but never puts its corners outside ordinary reef clearance, even when warning', () => {
    const [hw,h]=HARBOUR_RAY.size, body=part('body'), tail=part('ray-tail'), tip=part('ray-tail-tip');
    expect(max(tail,2)).toBeGreaterThan(min(body,2));
    expect(max(tip,2)).toBeGreaterThan(min(tail,2));
    expect(min(tip,2)).toBeLessThan(min(tail,2));
    for(const segment of [tail,tip]) {
      // Reef pulses to .3; the shared visual rig scales X/Z by 1+.35*pulse and Y by 1+.2*pulse.
      const turnRadius=Math.hypot(segment.size[0]/2,min(segment,2)) * (1+.35*.3);
      expect(turnRadius).toBeLessThan(hw);
      expect(max(segment,1)*(1+.2*.3)).toBeLessThan(h);
    }
  });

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
  const rig=(blocked:(x:number,y:number,z:number)=>boolean=()=>false) => {
    let actor:Enemy, hits=0, tells=0, probes=0, spawns=0, removes=0;
    const wet:ReefHost['wet']=(x,y,_z)=>{ probes++; return x>31 && y<1 && y>-6 && !blocked(x,y,_z); };
    const reef=new HarbourReef(0,0,0,{
      wet,
      spawn: pos => { spawns++; return actor={body:{...pos,h:0.38,hw:0.55},alive:true,faction:'neutral',scale:1,flash:0,frozen:0,thaw:0} as Enemy; },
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
  it('neither warns nor attacks through a solid pillar, and cancels a windup when sight is lost',()=>{
    let wall=true;
    const r=rig(x=>wall && x===47);
    r.swim(48.2,-3.3,-14.5,3);
    expect(r.result().spawns).toBe(1); expect(r.result().tells).toBe(0);
    expect(r.result().hits).toBe(0);
    wall=false; r.swim(48.2,-3.3,-14.5,0.12);
    expect(r.result().tells).toBe(1);
    wall=true; r.swim(48.2,-3.3,-14.5,1.3);
    expect(r.result().hits).toBe(0); expect(r.result().actor.body.x).toBeLessThan(47);
  });
  it('freezing halts windup, motion and damage while the one owner decays hit flash and thaw',()=>{
    const r=rig(); r.swim(46,-3.3,-15,0.2); const e=r.result().actor;
    const xyz=[e.body.x,e.body.y,e.body.z]; e.frozen=0.5; e.flash=0.15;
    r.swim(46,-3.3,-15,0.1);
    expect(e.frozen).toBeCloseTo(0.4); expect(e.flash).toBeCloseTo(0.05);
    r.swim(46,-3.3,-15,0.4);
    expect(e.flash).toBe(0); expect(e.frozen).toBeCloseTo(0);
    expect([e.body.x,e.body.y,e.body.z]).toEqual(xyz); expect(r.result().hits).toBe(0);
    r.swim(46,-3.3,-15,0.05); expect(e.thaw).toBeCloseTo(3,1); expect(r.result().tells).toBe(2);
    r.swim(46,-3.3,-15,0.2); expect(e.thaw).toBeCloseTo(2.77,1); expect(r.result().hits).toBe(0);
  });
  it('restores spent home IDs, including a retreat saved before its next simulation step',()=>{
    const r=rig(); r.swim(46,-3.3,-15,0.5); r.result().actor.hidden=true;
    expect(r.reef.snapshot()).toEqual([0]);
    r.reef.clear(); // same-tick realm exit before another update after the hit
    r.swim(46,-3.3,-15,2); expect(r.result().spawns).toBe(1);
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

describe('streamed harbour reefs', () => {
  it('keeps one ray per nearby reef, despawns far away and persists separate home IDs', async () => {
    const { HarbourReefs } = await import('../src/game/harbour-ray');
    const actors: Enemy[] = [];
    const reefs = new HarbourReefs(0,0,0,{
      wet: (x,y) => x > 31 && y < 1 && y > -6,
      spawn: pos => { const e={body:{...pos,h:.38,hw:.55},alive:true,faction:'neutral',scale:1,flash:0,frozen:0,thaw:0} as Enemy; actors.push(e); return e; },
      remove: () => {}, touch: () => {}, warn: () => {},
    });
    const at = { x:45,y:-3,z:0 };
    for (let i=0;i<60;i++) reefs.update(1/60,at,1.7);
    // every reef of RAY_REEFS within reach of (45, 0) streams its own resident (the full habitat set since #944)
    expect(actors).toHaveLength(4);
    actors[0].hidden=true; actors[1].hidden=true;
    expect(reefs.snapshot()).toEqual([0,2]);
    const newReefs = new HarbourReefs(0,0,0,{wet:()=>true,spawn:()=>({} as Enemy),remove:()=>{},touch:()=>{},warn:()=>{}});
    newReefs.restore([0,2]); expect(newReefs.snapshot()).toEqual([0,2]);
  });
});

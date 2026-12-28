import {describe,expect,it} from 'vitest';
import {EGO_BOSS_START_Z,EGO_CHARGE_DAMAGE,EGO_LIFE_FLOOR,EGO_MOTION_PERIOD,EGO_VOICE_HOLD_SECONDS,SeparationEncounter,separationMotion,sweptCharge,type EgoPoint} from '../src/ego/separation-encounter';
const at:EgoPoint={x:0,y:1.9,z:1000};
const frame=(e:SeparationEncounter,p=at,positive=false)=>e.combat(1/60,p,p,positive);
function phase(e:SeparationEncounter,state:string,p=at){
  for(let i=0;i<600;i++){
    const r=frame(e,p);
    if(e.attack===state)return r;
  }
  throw Error(state);
}
describe('Ego charge encounter',()=>{
  it('only a charging encounter ends in dialogue, with no attack in idle proximity',()=>{
    const e=new SeparationEncounter();
    // Standing in the idle face and even firing positively never arms the ending.
    expect(e.combat(.1,e.contact,e.contact,true)).toEqual({});
    expect(e.hit(10,true)).toBe(false);
    expect(e.phase).toBe('approach');
    expect(e.finishDialogue()).toBe(false);
  });
  it('telegraphs then briefly holds the player with its voice, without starting dialogue',()=>{
    const e=new SeparationEncounter();
    expect(phase(e,'voice-windup').cue).toBe('windup');
    expect(phase(e,'voice').hold).toBe(EGO_VOICE_HOLD_SECONDS);
    expect(e.phase).toBe('approach');
    expect(e.voiceAmount).toBeGreaterThan(.9);
    expect(frame(e).hold).toBeUndefined();
  });
  it('hits a negative player once, deals exactly one heart before normal defences, and recovers',()=>{
    const e=new SeparationEncounter();phase(e,'charge');
    let impact;let n=0;
    for(let i=0;i<90;i++){const r=frame(e);if(r.impact){n++;impact=r.impact;}}
    expect(n).toBe(1);expect(impact?.z).toBeLessThan(-.9);expect(EGO_CHARGE_DAMAGE).toBe(100);expect(e.phase).toBe('approach');
  });
  it('reads current polarity, brakes farther out and enters the same dialogue and release',()=>{
    const e=new SeparationEncounter();phase(e,'charge');
    let r;
    for(let i=0;i<60&&e.phase==='approach';i++)r=frame(e,at,true);
    expect(r?.cue).toBe('brake');expect(r?.impact).toBeUndefined();
    expect(e.contact.z-at.z).toBeGreaterThan(2.7);expect(e.phase).toBe('recoil');
    expect(e.pose().z).toBe(at.z);e.step(2);expect(e.phase).toBe('dialogue');
    expect(e.pose().y).toBeGreaterThan(at.y);
    expect(e.finishDialogue()).toBe(true);e.step(3);expect(e.phase).toBe('sun');
  });
  it('can be dodged late without changing polarity or creating a false ending',()=>{
    const e=new SeparationEncounter();phase(e,'charge');const side={...at,x:7};
    for(let i=0;i<90;i++){const r=frame(e,side,true);expect(r.cue).not.toBe('brake');expect(r.impact).toBeUndefined();}
    expect(e.phase).toBe('approach');
  });
  it('sweeps fast movement rather than tunnelling and misses raised players',()=>{
    const a=at,b={...at,z:1008},c={...at,z:996};
    expect(sweptCharge(a,a,b,c,1.68)).toBeCloseTo((8-1.68)/12);
    expect(sweptCharge({...a,y:9},{...a,y:9},b,c,1.68)).toBeNull();
  });
  it('keeps the impossible life floor, regeneration and cap on reinforcements',()=>{
    const e=new SeparationEncounter();
    for(let i=0;i<200;i++)expect(e.hit(300)).toBe(true);
    expect(e.hp).toBeGreaterThan(EGO_LIFE_FLOOR);expect(e.hp).toBeLessThan(EGO_LIFE_FLOOR+.01);
    const low=e.hp;e.step(1);expect(e.hp).toBeGreaterThan(low+.04);
    expect(e.reinforcementCount(10,14)).toBe(2);expect(e.reinforcementCount(0,20)).toBe(0);
  });
  it('keeps the figure-eight alternation',()=>{
    expect(separationMotion(EGO_MOTION_PERIOD).phase).toBe('opening');
    expect(separationMotion(3.75).offset.y).toBeGreaterThan(3.7);
    expect(separationMotion(8.5).offset.x).toBeGreaterThan(3);
    expect(separationMotion(9.45).offset.x).toBeLessThan(-3);
    expect(separationMotion(13.45).phase).toBe('weave');
  });
});

it('keeps the first ten shots from collapsing the Ego health bar, even with heavy boosts',()=>{
  const base=new SeparationEncounter(),boosted=new SeparationEncounter();
  for(let i=0;i<10;i++){base.hit(3.5);boosted.hit(999);}
  expect(base.hp).toBeGreaterThan(.75);
  expect(boosted.hp).toBeGreaterThan(.55);
  expect(boosted.hp).toBeLessThan(.7);
  for(let i=0;i<300;i++)boosted.hit(999);
  expect(boosted.hp).toBeGreaterThan(EGO_LIFE_FLOOR);
});

it('lifts to deliver distinct clues without stun or damage, then leaves the charge intact',()=>{
  const e=new SeparationEncounter();
  const lines:string[]=[];
  let peak=0;
  let charged=false;
  for(let i=0;i<60*90&&lines.length<3;i++){
    const r=frame(e);
    if(r.taunt)lines.push(r.taunt);
    if(e.taunt){
      peak=Math.max(peak,e.contact.y);
      expect(r.hold).toBeUndefined();
      expect(r.impact).toBeUndefined();
    }
    if(r.cue==='charge')charged=true;
  }
  expect(lines).toEqual(['ego.taunt.fear','ego.taunt.damage','ego.taunt.ending']);
  expect(peak).toBeGreaterThan(7.9);
  expect(charged).toBe(true);
  expect(e.phase).toBe('approach');
});

it('withdraws the clue when you leave the arena and never fires it during the final dialogue',()=>{
  const e=new SeparationEncounter();
  phase(e,'taunt');
  expect(e.taunt).toBe('ego.taunt.fear');
  frame(e,{...at,z:EGO_BOSS_START_Z-2});
  expect(e.taunt).toBeUndefined();
  phase(e,'charge');
  for(let i=0;i<60&&e.phase==='approach';i++)frame(e,at,true);
  expect(e.phase).toBe('recoil');
  expect(e.taunt).toBeUndefined();
});

it('drops well below half under steady fire and heals without pause, even at rest near full',()=>{
  const sustained=(damage:number,rate:number)=>{
    const e=new SeparationEncounter();
    for(let i=0;i<60*30;i++){
      if(Math.floor((i+1)*rate/60)>Math.floor(i*rate/60))e.hit(damage);
      e.step(1/60);
    }
    return e;
  };
  const base=sustained(3.5,2.7),strong=sustained(40,6);
  expect(base.hp).toBeLessThan(.55);
  expect(strong.hp).toBeLessThan(.3);
  expect(strong.hp).toBeGreaterThan(EGO_LIFE_FLOOR);
  for(const e of [base,strong]){
    let last=e.hp;
    for(let i=0;i<5;i++){e.step(1);expect(e.hp).toBeGreaterThan(last+.01);last=e.hp;}
  }
});

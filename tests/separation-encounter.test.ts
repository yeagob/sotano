import {describe,expect,it} from 'vitest';
import {EGO_BOSS_START_Z,EGO_CHARGE_DAMAGE,EGO_HEAL,EGO_LIFE,egoHealing,EGO_MOTION_PERIOD,EGO_VOICE_HOLD_SECONDS,SeparationEncounter,separationMotion,sweptCharge,type EgoPoint} from '../src/ego/separation-encounter';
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
  it('has ten thousand life and doubles its healing each time that life halves',()=>{
    const e=new SeparationEncounter();
    expect([EGO_LIFE,EGO_HEAL,e.life,e.hp]).toEqual([10000,20,10000,1]);
    expect([10000,5001,5000,2500,1250,625].map(egoHealing)).toEqual([20,20,40,80,160,320]);
    e.hit(7600);
    const from=e.life;e.step(1);
    expect(e.life-from).toBeCloseTo(80);
    expect(e.reinforcementCount(10,14)).toBe(2);expect(e.reinforcementCount(0,20)).toBe(0);
  });
  it('heals the same whatever the frame length, and fills up without passing the top',()=>{
    const a=new SeparationEncounter(),b=new SeparationEncounter();
    for(const e of [a,b])e.hit(9990);
    a.step(10);for(let i=0;i<600;i++)b.step(1/60);
    expect(a.life).toBeCloseTo(b.life,3);
    a.step(1000);expect(a.hp).toBe(1);
  });
  it('keeps the figure-eight alternation',()=>{
    expect(separationMotion(EGO_MOTION_PERIOD).phase).toBe('opening');
    expect(separationMotion(3.75).offset.y).toBeGreaterThan(3.7);
    expect(separationMotion(8.5).offset.x).toBeGreaterThan(3);
    expect(separationMotion(9.45).offset.x).toBeLessThan(-3);
    expect(separationMotion(13.45).phase).toBe('weave');
  });
});

it('barely shows a small intention',()=>{
  const e=new SeparationEncounter();
  for(let i=0;i<10;i++)e.hit(3.5);
  expect(e.hp).toBeGreaterThan(.996);
});

it('cannot be finished by the strongest fire, by bombs or by one enormous hit',()=>{
  for(const strength of [EGO_LIFE,1e9,Number.MAX_VALUE]){
    const e=new SeparationEncounter();
    for(let i=0;i<50;i++)e.hit(strength);
    expect(e.life).toBeGreaterThan(0);
    expect(e.phase).toBe('approach');
    e.step(1);expect(e.life).toBeGreaterThan(500);
  }
  const e=new SeparationEncounter();
  let low=EGO_LIFE;
  for(let i=0;i<60*120;i++){
    if(i%2===0)e.hit(999);
    if(i%6===0)e.hit(100);
    low=Math.min(low,e.life);
    e.step(1/60);
  }
  expect(low).toBeGreaterThan(0);
  const last=e.life;e.step(1);expect(e.life).toBeGreaterThan(last+300);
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

it('settles where the healing meets the fire, lower for a stronger build',()=>{
  const held=(damage:number,rate:number)=>{
    const e=new SeparationEncounter();
    for(let i=0;i<60*400;i++){
      if(Math.floor((i+1)*rate/60)>Math.floor(i*rate/60))e.hit(damage);
      e.step(1/60);
    }
    return e.hp;
  };
  expect(held(3.5,2.7)).toBeGreaterThan(.99);
  const strong=held(20,6),stronger=held(100,10);
  expect(strong).toBeLessThan(.3);
  expect(stronger).toBeLessThan(strong);
  expect(stronger).toBeGreaterThan(0);
});

import { describe, expect, it } from 'vitest';
import { SandWorm, WORM, type WormBody } from '../src/entities/sand-worm';

function rig() {
  let floor: 'sand'|'other'|'diamond' = 'sand', signs = 0;
  const worm = new SandWorm({ random: () => .25, returnDraw: () => .5, ground: () => 10, crack: () => {},
    footing: () => floor, excavatesLandmarks: true, guardianRipple: () => signs++ }, 0, 0);
  const b: WormBody = {x: 0,y: 10,z: 0,h: 1.8,hw: .3,vx: 0,vy: 0,vz: 0,onGround: true};
  function frames(seconds: number, move = false, input = move) {
    for(let i=0;i<Math.round(seconds*20);i++){if(move) b.x=Math.sin(i*.05)*5; worm.update(.05,b,true,input);}
  }
  return {worm,b,frames,foot:(m: typeof floor)=>{floor=m;},signs:()=>signs};
}
describe('desert worm refuge and return',()=>{
  it('finishes the active pass, ignores air/other floors and attacks again only after sand',()=>{
    const r=rig(); r.frames(44); expect(r.worm.state).toBe('cruise');
    r.foot('diamond'); r.frames(.05); expect(r.worm.state).toBe('cruise');
    r.frames(75); expect(r.worm.state).toBe('hidden');
    r.foot('other'); r.frames(60); r.foot('sand'); r.b.onGround=false; r.frames(60);
    expect(r.worm.state).toBe('hidden'); r.b.onGround=true; r.frames(31);
    expect(r.worm.state).toBe('telegraph');
  });
  it('migrates a slain worm and counts displacement with movement input only on grounded sand',()=>{
    const r=rig(); r.worm.loadState({...r.worm.saveState(),state:'dead'});
    r.frames(200); r.frames(10,true,false); r.foot('other');r.frames(20,true);
    r.foot('sand');r.b.onGround=false;r.frames(20,true);r.b.onGround=true;
    expect(r.worm.saveState().returnRemaining).toBe(150);
    r.frames(100,true); expect(r.worm.saveState().returnRemaining).toBeCloseTo(50,0);
    r.frames(51,true); expect(r.worm.state).toBe('telegraph'); expect(r.worm.mouthBlasts).toBe(0);
  });
  it('signals a rewarded guardian quietly, never spawns another',()=>{
    const r=rig(); r.worm.loadState({...r.worm.saveState(),state:'gone',tamed:true,rewarded:true});
    r.frames(190,true);expect(r.signs()).toBeGreaterThan(1);expect(r.worm.state).toBe('gone');expect(r.worm.solid).toBe(false);
  });
  it('cannot eject a player into the joint of two neighbouring plates',()=>{
    const r=rig();r.frames(46);
    const [a,e]=r.worm.segments;const x=(a.x+e.x)/2,z=(a.z+e.z)/2;
    Object.assign(r.b,{x,z,y:Math.min(a.top,e.top)-1}); r.worm.support(r.b,false);
    expect(Math.hypot(r.b.x-x,r.b.z-z)).toBeGreaterThan(WORM.radius-.1);
  });
});

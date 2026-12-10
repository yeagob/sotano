import {describe,it,expect} from 'vitest';
import {SeparationEncounter,EGO_TOUCH,separationMotion,EGO_MOTION_PERIOD} from '../src/ego/separation-encounter';
import {SeparationFace} from '../src/ego/separation-face';
const before={...EGO_TOUCH,z:1010},after={...EGO_TOUCH,z:1012};
describe('The receptive face',()=>{
  it('cannot be defeated by an arbitrarily strong build and gives diminishing returns',()=>{
    const e=new SeparationEncounter(); e.hit(1e10);expect(e.hp).toBe(.75); e.hit(1e10);expect(e.hp).toBe(.625);
    for(let i=0;i<200;i++)e.hit(Number.MAX_VALUE);expect(e.hp).toBeGreaterThan(.5);expect(e.phase).toBe('approach');
    const low=e.hp;e.step(.125);const gain=e.hp-low; e.step(100); e.hit(1);const high=e.hp;e.step(.125);expect(e.hp-high).toBeLessThan(gain);
    const previous=e.hp;e.hit(40,true);e.hit(NaN);e.hit(Infinity);expect(e.hp).toBe(previous);
  });
  it('only a physical crossing from the platform at face height starts a single recoil',()=>{
    const e=new SeparationEncounter();expect(e.cross(after,before)).toBe(false);expect(e.cross({...before,z:NaN},after)).toBe(false);
    expect(e.cross(before,{...after,z:Infinity})).toBe(false);expect(e.cross({...before,y:7},{...after,y:7})).toBe(false);
    expect(e.cross({...before,x:8},{...after,x:8})).toBe(false);expect(e.finishDialogue()).toBe(false);
    expect(e.cross(before,after)).toBe(true);expect(e.pose().z).toBe(EGO_TOUCH.z);expect(e.cross(before,after)).toBe(false);
    e.step(.36);expect(e.pose().z).toBeLessThan(EGO_TOUCH.z);e.step(1);expect(e.phase).toBe('dialogue');
    expect(e.finishDialogue()).toBe(true);e.step(1);expect(e.dissolve).toBeGreaterThan(0);expect(e.phase).toBe('release');
    e.step(2);expect(e.phase).toBe('sun');expect(e.finishDialogue()).toBe(false);
  });
  it('never overspawns and freezes reinforcements on embrace',()=>{
    const e=new SeparationEncounter();expect(e.reinforcementCount(15,100)).toBe(0);
    expect(e.reinforcementCount(10,4)).toBe(4);expect(e.reinforcementCount(8,9)).toBe(0);e.step(3);
    expect(e.reinforcementCount(2,30)).toBe(18);e.step(3);e.cross(before,after);expect(e.reinforcementCount(0,20)).toBe(0);
  });
  it('rises, swings, weaves, and always comes to a full two-second opening',()=>{
    for(const t of [0,2,5.5,7.3,10.6,12.4,16.3,EGO_MOTION_PERIOD])expect(separationMotion(t)).toEqual({phase:'opening',offset:{x:0,y:0,z:0}});
    expect(separationMotion(3.75).offset.y).toBeGreaterThan(3.7);
    expect(separationMotion(8.5).offset.x).toBeGreaterThan(3);
    expect(separationMotion(9.45).offset.x).toBeLessThan(-3);
    expect(separationMotion(13.45).phase).toBe('weave');
    expect(separationMotion(14.98).offset.x).toBeLessThan(-2);
    for(const t of [2.1,5.4,7.4,10.5,12.5,15.95])for(const axis of ['x','y','z'] as const){
      expect(Math.abs(separationMotion(t+.001).offset[axis]-separationMotion(t-.001).offset[axis])).toBeLessThan(.001);
    }
  });
  it('rejects on-center jumping during high phase and freezes a genuine moving target on contact',()=>{
    const e=new SeparationEncounter();e.advanceMotion(3.75);
    expect(e.motionPhase).toBe('rise');
    expect(e.cross(before,{...after,z:1013})).toBe(false);
    const standing={...e.contact,z:e.contact.z+.1};
    e.advanceMotion(1.0);expect(e.cross(standing,standing)).toBe(false);
    const c=e.contact;
    expect(e.cross({...c,z:c.z-2},{...c,z:c.z+1})).toBe(true);
    const frozen=e.contact;
    e.advanceMotion(14);e.step(2);expect(e.contact).toEqual(frozen);
    const face=new SeparationFace();face.setAnchor(frozen);
    expect(face.root.position.y).toBeCloseTo(frozen.y+1.6);face.dispose();
  });
  it('reduced motion is still while listening and opens the jaw while talking without changing lights',()=>{
    const f=new SeparationFace();f.update(0,{reducedMotion:true});const orig=Array.from(f.mesh.instanceMatrix.array);
    f.update(.2,{reducedMotion:true});expect(Array.from(f.mesh.instanceMatrix.array)).toEqual(orig);
    const colors=f.mesh.instanceColor?.version;f.update(.2,{reducedMotion:true,speaking:true});expect(Array.from(f.mesh.instanceMatrix.array)).not.toEqual(orig);
    expect(f.mesh.instanceColor?.version).toBe(colors);f.update(0,{dissolve:1});expect(f.root.visible).toBe(false);f.dispose();
  });
});

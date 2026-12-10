import {describe,it,expect} from 'vitest';
import {SeparationEncounter,EGO_TOUCH} from '../src/ego/separation-encounter';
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
  it('reduced motion is still while listening and opens the jaw while talking without changing lights',()=>{
    const f=new SeparationFace();f.update(0,{reducedMotion:true});const orig=Array.from(f.mesh.instanceMatrix.array);
    f.update(.2,{reducedMotion:true});expect(Array.from(f.mesh.instanceMatrix.array)).toEqual(orig);
    const colors=f.mesh.instanceColor?.version;f.update(.2,{reducedMotion:true,speaking:true});expect(Array.from(f.mesh.instanceMatrix.array)).not.toEqual(orig);
    expect(f.mesh.instanceColor?.version).toBe(colors);f.update(0,{dissolve:1});expect(f.root.visible).toBe(false);f.dispose();
  });
});

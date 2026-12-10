import {describe,it,expect} from 'vitest';
import * as THREE from 'three';
import { EgoCollapse } from '../src/ego/collapse';
import {COLLAPSE_LIMIT,COLLAPSE_SECONDS,QUIET_SECONDS,CollapseClock,collectCollapse,collapseBounds} from '../src/ego/collapse-plan';
const bounds=collapseBounds({x0:1,y0:1,z0:1,w:28,d:16,height:9}),origin={x:14.5,y:1,z:7.5};
const materialAt=(x:number,y:number,z:number)=>!(x===3&&z===5&&y===0)&&(x===0||x===29||y===0||y===10||z===0||z===17)?5:0;
const room={bounds,origin,materialAt};
describe('the last thing to fall is the roof',()=>{
 it('starts under the feet, propagates outward, preserves holes and empty space and separates the three acts',()=>{
   const p=collectCollapse(room),floor=p.filter(c=>c.shell===0),walls=p.filter(c=>c.shell===1),roof=p.filter(c=>c.shell===2);
   expect(p.length).toBeLessThan(COLLAPSE_LIMIT);expect(roof.length).toBeGreaterThan(200);
   expect(floor.some(c=>c.x===3.5&&c.z===5.5)).toBe(false);
   expect(floor.slice().sort((a,b)=>a.delay-b.delay)[0]).toMatchObject({x:14.5,z:7.5});
   expect(Math.max(...floor.map(x=>x.delay))).toBeLessThan(Math.min(...walls.map(x=>x.delay)));
   expect(Math.max(...walls.map(x=>x.delay))).toBeLessThan(Math.min(...roof.map(x=>x.delay)));
   const low=collectCollapse({...room,lowDetail:true});expect(low.length).toBeLessThan(p.length*.65);
   expect(low.reduce((n,x)=>n+x.width,0)).toEqual(p.length);
 });
 it('either path (normal/reduced/skip) commits a single callback even with a long paused tab',()=>{
   for (const quiet of [true,false]){
     const cues:string[]=[];let calls=0;
     const c=new CollapseClock(quiet,v=>cues.push(v),()=>{calls++;c.complete();});
     c.advance(.1);c.advance(NaN);c.advance(1000);c.complete();c.advance(1);
     expect(calls).toBe(1);expect(cues).toEqual(['thread']);expect(c.time).toBe(quiet?QUIET_SECONDS:COLLAPSE_SECONDS);
   }
 });
 it('owns its single render draw but not the scene, shared atlas, or the gameplay room',()=>{
   const scene=new THREE.Scene(),atlas=new THREE.Texture();let finishes=0,atlasDisposed=false;
   atlas.addEventListener('dispose',()=>{atlasDisposed=true;});
   const c=new EgoCollapse({...room,scene,atlas,onRevealCave:()=>{finishes++;}});
   expect(scene.children).toEqual([c.root]);expect(c.root.children.length).toBe(1);
   c.skip();c.skip();c.dispose();expect(scene.children).toHaveLength(0);expect(finishes).toBe(1);expect(atlasDisposed).toBe(false);
   const abort=new EgoCollapse({...room,scene,atlas,onRevealCave:()=>{finishes++;}});
   abort.dispose();abort.skip();expect(finishes).toBe(1);
 });
});

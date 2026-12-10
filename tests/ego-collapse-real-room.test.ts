import {it,expect} from 'vitest';
import {buildRun} from './helpers';
import {collapseBounds,collectCollapse} from '../src/ego/collapse-plan';
it('uses the generated Shadow arena, with bounded awake rubble rather than a particle per world cell',()=>{
 const run=buildRun(951), arena=run.floors[9].rooms.find(r=>r.type==='boss')!;
 const origin={x:arena.x0+arena.w/2,y:arena.y0,z:arena.z0+arena.d/2};
 for(const lowDetail of [false,true]){
   const p=collectCollapse({origin,bounds:collapseBounds(arena),materialAt:(x,y,z)=>run.w.get(x,y,z),lowDetail});
   const maxAwake=Math.max(...Array.from({length:220},(_,i)=>p.filter(c=>c.delay<=i*.05&&i*.05<c.delay+c.life).length));
   console.info({lowDetail,count:p.length,maxAwake});
   expect(p.length).toBeGreaterThan(100);expect(maxAwake).toBeLessThanOrEqual(lowDetail?400:900);
 }
});

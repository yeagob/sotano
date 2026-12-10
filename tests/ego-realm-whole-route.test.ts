import { it,expect } from 'vitest';
import * as THREE from 'three';
import { Player,type PlayerHooks } from '../src/entities/player';
import { BASE_STATS } from '../src/core/stats';
import type { Input } from '../src/input/input';
import { EgoCaveWorld } from '../src/ego/cave-world';
import { EgoRealmRuntime,type CaveSpawn } from '../src/ego/realm-runtime';
import { egoCaveColumn,egoCaveLanes } from '../src/world/ego-cave';
it('walks actual player from entry to final lip while streaming the whole realm',()=>{
 const seed=23,w=new EgoCaveWorld(seed),p=new Player();p.spawnAt(.5,1,3.5);p.body.onGround=true;p.yaw=Math.PI;
 let frame=0; const input={hit:(key:string)=>key==='jump'&&p.body.z>970&&frame%25===0,held:()=>false,move:{x:0,y:1},lookDX:0,lookDY:0,sensitivity:1} as unknown as Input;
 const hooks:PlayerHooks={jump:v=>v,land:()=>{},bump:v=>v}; const scene=new THREE.Scene(), ids=new Set<string>(), visited=new Set<number>();let peak=0;
 const rt=new EgoRealmRuntime({seed,scene,view:{group:new THREE.Group(),update:()=>{},dispose:()=>{}},spawnBudget:2,actors:{spawn:(spec:CaveSpawn)=>{ids.add(spec.key);return spec;},alive:()=>true,snapshot:()=>({}),despawn:(a:CaveSpawn)=>{ids.delete(a.key);}}});
 let furthest=0,last=0,stuck=0,lava=false;
 for(frame=0;frame<60*600&&p.body.z<1008;frame++){
  const lane=egoCaveLanes(seed,p.body.z+2)[1]+.5;input.move.x=Math.max(-.7,Math.min(.7,-(lane-p.body.x)*.6));
  p.update(1/60,input,BASE_STATS,w.solid.bind(w),hooks);rt.update(p.body.z);peak=Math.max(peak,ids.size);visited.add(Math.floor(p.body.z/32));lava ||= egoCaveColumn(seed,p.body.x,p.body.z).lava;
  if(p.body.z>furthest+.01){furthest=p.body.z;last=frame;}stuck=Math.max(stuck,frame-last);if(frame-last>60*20)break;
 }
 console.log(JSON.stringify({frame,z:p.body.z,y:p.body.y,furthest,visited:visited.size,peak,lava,stuckFrames:stuck,keys:[...ids].slice(0,4)}));
 expect(p.body.z).toBeGreaterThan(1007);expect(lava).toBe(false);expect(peak).toBeLessThanOrEqual(80);expect(w.solid(0,1,-1)).toBe(true);rt.dispose();
},60000);

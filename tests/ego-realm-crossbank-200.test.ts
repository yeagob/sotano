import { createEgoSteering } from '../src/ego/native-steering';
import { it, expect } from 'vitest';
import * as THREE from 'three';
import { Player } from '../src/entities/player';
import { Enemies, type EnemyHost } from '../src/entities/enemies';
import { EgoCaveWorld } from '../src/ego/cave-world';
import { egoCaveSafe, egoCaveColumn, egoCaveLanes } from '../src/world/ego-cave';
import type { Enemy } from '../src/enemies/types';
it('examines cross-bank pursuit',async()=>{
 const w=new EgoCaveWorld(200),scene=new THREE.Scene(),p=new Player();p.spawnAt(.5,1,3.5);p.room=6001;p.id=1;const registered=new Map<number,Enemy>();let next=1,contacts=0,enemies!:Enemies;
 const enemyHost={solid:w.solid.bind(w),worldVersion:()=>0,elemVersion:()=>0,actors:()=>[p,...registered.values()],actor:(id:number)=>id===1?p:registered.get(id),room:()=>({id:6001,x0:-52,y0:1,z0:0,w:104,d:96}),pickupsIn:()=>[],hazard:(_e:Enemy,x:number,_y:number,z:number)=>egoCaveSafe(200,x,z)?null:'avoid',steer:createEgoSteering(200),draw:()=>.5,contact:()=>{contacts++;},practices:()=>[],health:()=>48,bombs:()=>0,placeBomb:()=>{},projectileHit:()=>{},projectileBlock:()=>false,smash:()=>false,burst:()=>{},died:()=>{},particles:()=>{},hurtActor:()=>{},affectActor:()=>{},arena:()=>{},summon:()=>{},cue:()=>{},quake:()=>{},drop:()=>{},suffocate:()=>{}} as EnemyHost;
 enemies=new Enemies(scene,enemyHost);
 const def=(await import('../src/content/enemies')).ENEMY_BY_ID.get('doubt')!;
 for(const seed of [200]) { for(const z of [49,81]) {const lanes=egoCaveLanes(seed,z);p.body.x=lanes[1]+.5;p.body.z=z+.5;p.body.y=egoCaveColumn(seed,p.body.x,p.body.z).floor;let x=lanes[0]+.5; const e=enemies.spawn(def,++next,6001,x,egoCaveColumn(seed,x,z).floor,z+.5,20,def.speed,def.contactDamage,new Set());e.spawning=0;registered.set(e.id,e);contacts=0;let lava=false;const start=Math.hypot(e.body.x-p.body.x,e.body.z-p.body.z);let best=start;for(let i=0;i<3600;i++){enemies.update(1/60);lava ||= egoCaveColumn(seed,e.body.x,e.body.z).lava;best=Math.min(best,Math.hypot(e.body.x-p.body.x,e.body.z-p.body.z));}console.log(JSON.stringify({z,start,best,end:Math.hypot(e.body.x-p.body.x,e.body.z-p.body.z),x:e.body.x,ez:e.body.z,y:e.body.y,hp:e.hp,alive:e.alive,target:e.targetId,px:p.body.x,pz:p.body.z}));expect(best).toBeLessThan(1);expect(contacts).toBeGreaterThan(0);expect(lava).toBe(false);enemies.dissolve(e);registered.delete(e.id);const n=enemies.list.indexOf(e);if(n>=0)enemies.list.splice(n,1);} } enemies.dispose();
},60000);

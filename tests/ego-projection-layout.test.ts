import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Enemies, type EnemyHost } from '../src/entities/enemies';
import { Player } from '../src/entities/player';
import { ENEMY_BY_ID } from '../src/content/enemies';
import { EGO_CAVE_PROJECTION_KINDS, nativeCaveProjections } from '../src/ego/native-projections';
import { hunting } from '../src/ego/projection-hunt';
import { createEgoSteering } from '../src/ego/native-steering';
import { egoProjectionLayout } from '../src/ego/projection-layout';
import { EgoCaveWorld } from '../src/ego/cave-world';
import { egoCaveChunk, egoCaveColumn, egoCaveLanes, egoCaveSafe } from '../src/world/ego-cave';
import type { Enemy } from '../src/enemies/types';

describe('the cave projections leave the centre line',()=>{
  it('scatters 20 safe and irregular anchors including both banks on every existing chunk',()=>{
    for(const seed of [0,23,52,200,543919])for(let chunk=0;chunk<31;chunk++){
      const points=egoProjectionLayout(seed,chunk);
      expect(points,seed+':'+chunk).toHaveLength(20);
      let left=0,right=0;const rows=new Set<number>();
      for(const q of points){
        const [l,,r]=egoCaveLanes(seed,q.z);
        left+=+(Math.floor(q.x)<=l+1);right+=+(Math.floor(q.x)>=r-1);
        rows.add(Math.floor(q.z));
        expect(egoCaveSafe(seed,q.x,q.z)).toBe(true);
        expect(q.y).toBe(egoCaveColumn(seed,q.x,q.z).floor);
      }
      expect(left,seed+':'+chunk).toBeGreaterThanOrEqual(5);
      expect(right,seed+':'+chunk).toBeGreaterThanOrEqual(5);
      expect(rows.size).toBeGreaterThan(9);
    }
    expect(egoProjectionLayout(52,12)).toEqual(egoProjectionLayout(52,12));
    expect(egoProjectionLayout(52,12)).not.toEqual(egoProjectionLayout(200,12));
  });

  function native(seed:number){
    const w=new EgoCaveWorld(seed),p=new Player(),cast=new Map<number,Enemy>();
    const solid=w.solid.bind(w),steer=createEgoSteering(seed,solid);
    p.id=1;p.room=-10;p.spawnAt(.5,1,100.5);
    const enemies=new Enemies(new THREE.Scene(),{
      solid,steer,worldVersion:()=>1,elemVersion:()=>1,actors:()=>[p,...cast.values()],
      actor:id=>id===p.id?p:cast.get(id),room:()=>({id:p.room,x0:-52,y0:1,z0:32,w:104,d:160}),
      pickupsIn:()=>[],hazard:(_e,x,_y,z)=>egoCaveSafe(seed,x,z)?null:'avoid',draw:()=>.5,
      contact:()=>{},practices:()=>[],health:()=>300,bombs:()=>0,placeBomb:()=>{},projectileHit:()=>{},
      projectileBlock:()=>false,smash:()=>false,burst:()=>{},died:()=>{},particles:()=>{},hurtActor:()=>{},
      affectActor:()=>{},arena:()=>{},summon:()=>{},cue:()=>{},quake:()=>{},drop:()=>{},suffocate:()=>{},
    } satisfies EnemyHost);
    return {p,cast,solid,steer,enemies};
  }
  it('uses the scattered slot but leaves a saved position and wounded HP unchanged',()=>{
    const seed=52,game=native(seed),{enemies,cast,solid,p}=game;
    let id=1;
    const adapter=nativeCaveProjections({enemies,seed,solid,room:p.room,playerId:()=>p.id,nextId:()=>++id,register:e=>cast.set(e.id,e),unregister:i=>{cast.delete(i);}});
    const chunk=5,slot=3;
    const spec={chunk,slot,key:'5:3',position:egoCaveChunk(seed,chunk).spawns[slot]};
    const live=adapter.spawn(spec,undefined)!;
    expect(live?.body.x).toBe(egoProjectionLayout(seed,chunk)[slot].x);
    const kept={...adapter.snapshot(live),hp:4};
    adapter.despawn(live);
    const restored=adapter.spawn(spec,kept)!;
    expect(adapter.snapshot(restored)).toEqual(kept);
    expect(restored.def).toBe(live.def);
    enemies.dispose();
  });
  it('uses real movement for every cave projection, including the stationary definitions',()=>{
    for(const seed of [23,200]){
      const {p,cast,steer,enemies}=native(seed);let id=1;
      const left=egoCaveLanes(seed,81)[0]+.5,mid=egoCaveLanes(seed,81)[1]+.5;
      p.spawnAt(mid,egoCaveColumn(seed,mid,81).floor,81.5);
      for(const kind of EGO_CAVE_PROJECTION_KINDS){
        const original=ENEMY_BY_ID.get(kind)!;
        const def=hunting(original,steer);
        const e=enemies.spawn(def,++id,p.room,left,egoCaveColumn(seed,left,81).floor,81.5,40,def.speed,def.contactDamage,new Set());
        e.targetId=p.id;e.spawning=0;cast.set(e.id,e);
        let travelled=0,wet=false;
        for(let i=0;i<1800;i++){
          enemies.update(1/60);
          travelled=Math.max(travelled,Math.hypot(e.body.x-left,e.body.z-81.5));
          wet||=egoCaveColumn(seed,e.body.x,e.body.z).lava;
        }
        expect(travelled,kind+'/'+seed).toBeGreaterThan(4);
        expect(wet,kind+'/'+seed).toBe(false);
        expect(e.alive,kind+'/'+seed).toBe(kind!=='panic');
        enemies.dissolve(e);cast.delete(e.id);
        const at=enemies.list.indexOf(e);if(at>=0)enemies.list.splice(at,1);
      }
      expect(ENEMY_BY_ID.get('paralysis')?.speed).toBe(0);
      enemies.dispose();
    }
  });
});

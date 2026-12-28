import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { EgoRealmRuntime, isCaveRosterSave, type CaveActorAdapter, type CaveSpawn, type CaveViewAdapter } from '../src/ego/realm-runtime';
import { egoCaveChunk, egoCaveWindow } from '../src/world/ego-cave';

type Actor={spec:CaveSpawn; health:number; dead:boolean};
function fixture(saved?:ReturnType<EgoRealmRuntime<Actor>['snapshot']>) {
  const scene=new THREE.Scene(), visible:number[]=[];
  let removed=0;
  const view:CaveViewAdapter={group:new THREE.Group(),update:z=>visible.push(z),dispose:()=>{removed++;}};
  const spawned:CaveSpawn[]=[];
  const actors:CaveActorAdapter<Actor>={
    spawn:(spec,previous)=>{spawned.push(spec);return {spec,health:Number(previous?.health??100),dead:false};},
    alive:a=>!a.dead,
    snapshot:a=>({health:a.health}),
    despawn:()=>{removed++;},
  };
  const runtime=new EgoRealmRuntime({seed:123,scene,view,actors,saved,spawnBudget:20});
  return {runtime,scene,spawned,visible,get removed(){return removed;}};
}
function fill(runtime:EgoRealmRuntime<Actor>,z:number) {for(let i=0;i<5;i++)runtime.update(z);}

describe('the isolated ego cave runtime',()=>{
  it('creates exactly the current and two ahead, never more than twenty per chunk',()=>{
    const {runtime,spawned,scene}=fixture();fill(runtime,0);
    expect(scene.children).toHaveLength(1);
    expect([...new Set(spawned.map(a=>a.chunk))]).toEqual([0,1,2]);
    expect(runtime.activeKeys).toHaveLength(60);
    expect(new Set(runtime.activeKeys).size).toBe(60);
    expect(spawned.every(a=>a.position.y===egoCaveChunk(123,a.chunk).spawns[a.slot].y)).toBe(true);
    fill(runtime,32);expect(runtime.activeKeys).toHaveLength(80);
    expect(new Set(runtime.activeKeys.map(k=>+k.split(':')[0]))).toEqual(new Set(egoCaveWindow(32)));
    runtime.dispose();expect(scene.children).toHaveLength(0);
  });
  it('retires the chunk two behind and restores exactly its survivor snapshots on return',()=>{
    const actors=new Map<string,Actor>();let deaths=0;const view:CaveViewAdapter={group:new THREE.Group(),update:()=>{},dispose:()=>{}};
    const adapter:CaveActorAdapter<Actor>={spawn:(spec,saved)=>{const a={spec,health:Number(saved?.health??100),dead:false};actors.set(spec.key,a);return a;},alive:a=>!a.dead,snapshot:a=>({health:a.health}),despawn:a=>{actors.delete(a.spec.key);}};
    const game=new EgoRealmRuntime({seed:123,scene:new THREE.Scene(),view,actors:adapter,spawnBudget:20});fill(game,0);
    actors.get('0:0')!.dead=true;actors.get('0:1')!.health=37;game.update(0);deaths++;
    fill(game,64);expect(actors.has('0:1')).toBe(false);expect(game.snapshot().slots['0:0']).toBe('dead');
    fill(game,0);expect(actors.has('0:0')).toBe(false);expect(actors.get('0:1')?.health).toBe(37);expect(deaths).toBe(1);
    const saved=game.snapshot();expect(isCaveRosterSave(saved)).toBe(true);game.dispose();
    const restored=new EgoRealmRuntime({seed:123,scene:new THREE.Scene(),view,actors:adapter,spawnBudget:20,saved});fill(restored,0);
    expect(actors.has('0:0')).toBe(false);expect(actors.get('0:1')?.health).toBe(37);restored.dispose();
  });
  it('does not spawn ordinary roster in final chunk; prevents positive intentions and positive bombs only through cave adapter',()=>{
    const {runtime,spawned}=fixture();fill(runtime,31*32+4);
    expect(spawned.some(s=>s.chunk===31)).toBe(false);expect(runtime.allowsIntention('positive')).toBe(false);
    expect(runtime.allowsIntention('negative')).toBe(true);expect(runtime.allowsBomb('negative')).toBe(true);expect(runtime.allowsBomb('positive')).toBe(false);runtime.dispose();
  });
  it('honours dry walkable anchors and solid floor in actual cave formula',()=>{
    const {runtime}=fixture();for(const index of [0,1,9,20,30])for(const a of egoCaveChunk(123,index).spawns){
      expect(runtime.unsafe(a.x,a.z)).toBe(false);expect(runtime.solid(a.x,a.y-1,a.z)).toBe(true);expect(runtime.solid(a.x,a.y,a.z)).toBe(false);
    }
    expect(runtime.solid(NaN,0,0)).toBe(true);runtime.dispose();
  });
  it('rejects malformed or out-of-range stored slots',()=>{
    expect(isCaveRosterSave({version:1,slots:{'0:0':'dead','30:19':{health:40}}})).toBe(true);
    expect(isCaveRosterSave({version:1,slots:{'32:0':'dead'}})).toBe(false);
    expect(isCaveRosterSave({version:1,slots:{'0:0':null}})).toBe(false);
    expect(isCaveRosterSave({version:2,slots:{}})).toBe(false);
  });
});

describe('the cave VoxelSpace adapter',()=>{
  it('round-trips signed X indices and keeps lava separate from solid',async()=>{
    const {EgoCaveWorld}=await import('../src/ego/cave-world');
    const {egoCaveColumn}=await import('../src/world/ego-cave');
    const {elemKind,EL_LAVA}=await import('../src/content/elements');
    const {AIR}=await import('../src/content/materials');
    const w=new EgoCaveWorld(123);
    for(const xyz of [[-60,4,0],[0,0,500],[63,95,1023]])expect(w.coords(w.idx(xyz[0],xyz[1],xyz[2]))).toEqual(xyz);
    expect(w.inside(-64,0,0)).toBe(true);expect(w.inside(-65,0,0)).toBe(false);expect(w.inside(0,0,1040)).toBe(false);
    let found=false;
    for(let z=20;z<80&&!found;z++)for(let x=-50;x<50&&!found;x++){
      const c=egoCaveColumn(123,x,z);if(c.lava){found=true;expect(w.get(x,c.floor,z)).toBe(AIR);expect(elemKind(w.elemAt(x,c.floor,z))).toBe(EL_LAVA);expect(w.solid(x,c.floor-1,z)).toBe(true);}
    }
    expect(found).toBe(true);
    expect(w.set(0,0,0,AIR)).toBe(true);expect(w.get(0,0,0)).toBe(AIR);expect(w.breakable(0,0,0)).toBe(false);
  });
});

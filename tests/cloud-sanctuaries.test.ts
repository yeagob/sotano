import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { MAT, AIR } from '../src/content/materials';
import { elemKind, EL_WATER } from '../src/content/elements';
import { Rng } from '../src/core/rng';
import { ActorRegistry } from '../src/entities/actors';
import { SkyWorld } from '../src/sky/world/sky-world';
import { SkyRealm } from '../src/sky/sky-realm';
import { CLOUD_ORDER, CloudSanctuaries, inBasinWater } from '../src/sky/floors/cloud-sanctuaries';
import { DEITIES } from '../src/sky/creatures/deities';
import { buildSkyLayout } from '../src/sky/layout';
import type { Body } from '../src/physics/voxel-collide';
import type { SkyHost, SkyRealmSet, FloorIndex } from '../src/sky/types';

/** A host with the player well away from the deities, and every call the realm and its deities make as a no-op. */
function fakeHost(actors: ActorRegistry): SkyHost {
  const noop = () => {};
  const player: Body = { x: 6, y: 10, z: 0, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8, onGround: true };
  return {
    time: () => 0,
    player: () => ({ body: player, eye: { x: 0, y: 0, z: 0 }, aim: { x: 1, y: 0, z: 0 }, hand: [], push: noop, slow: noop, hold: noop, carry: noop }),
    actors: () => actors,
    debris: () => ({ spawn: () => 0, max: 0 }),
    fork: (...path: (string | number)[]) => new Rng(path.length * 7 + 1),
    fx: noop, cue: noop, toast: noop, card: noop, bar: noop, place: noop, meetFloor: noop, gift: noop, travel: noop,
    drainSpirit: noop, spirit: () => 100, takeRandomPractice: () => null, sendUnderground: noop,
  } as unknown as SkyHost;
}


function setup() {
  const reg=new ActorRegistry();reg.setRealm('sky');
  const h=fakeHost(reg),gift=vi.fn();h.gift=gift;
  const r=SkyRealm.create(h,new THREE.Group(),layout=>({world:new SkyWorld(layout)} as unknown as SkyRealmSet),true);
  h.world=()=>r.set.world;h.hazards=()=>({} as ReturnType<SkyHost['hazards']>);
  return {r,h,gift};
}
describe('generation 57: cloud sanctuaries',()=>{
  it('only registers the Koala; each authentic positive victory reveals exactly one guardian and a natural cloud staircase',()=>{
    const {r,h,gift}=setup(); const w=r.set.world,won=vi.fn();r.onCloudWin=won;
    expect(r.plans.floors.map(f=>f.animal)).toEqual(['koala']);
    expect(r.creatures.all().map(a=>a.animal)).toEqual(['koala']);
    expect(w.get(132,31,162)).toBe(AIR);
    for(const [i,name] of CLOUD_ORDER.entries()){
      const n=(i+1) as FloorIndex,a=r.creatures.all().find(a=>a.animal===name)!;
      expect(r.fiveWon).toBe(false);r.creatures.update(.01,n);
      const player=h.player();h.player=()=>({...player,eye:{x:a.body.x,y:a.body.y+1,z:a.body.z}});
      const touch=()=>r.creatures.touch(a.id,'positive',true,a.body,'intent');
      for(let j=0;j<DEITIES[name].hits-1;j++)touch();
      expect(r.plans.floors.length).toBe(n); touch();
      expect(r.plans.floors.length).toBe(Math.min(n+1,5));expect(won).toHaveBeenLastCalledWith(name);
      expect(r.creatures.all().filter(a=>a.role==='deity').length).toBe(Math.min(n+1,5));
      if(!i){expect(w.get(132,31,162)).toBe(MAT.cloud);expect(w.base(132,31,162)).toBe(MAT.cloud);}
    }
    expect(r.fiveWon).toBe(true);expect(won).toHaveBeenCalledTimes(5);
    expect(gift).toHaveBeenCalledTimes(CLOUD_ORDER.filter(n=>DEITIES[n].won.gift).length);
  });
  it('restores a consecutive victory prefix without replaying rewards, and retains the exact original Sun and 108 platforms',()=>{
    const {r,gift}=setup(), cb=vi.fn();r.onCloudWin=cb;
    const legacy=buildSkyLayout((...p)=>new Rng(p.length*7+1));
    expect(legacy.floors[0].animal).toBe('panda');
    expect(r.plans.totality.sun).toEqual(legacy.totality.sun);
    expect(r.plans.totality.platforms).toEqual(legacy.totality.platforms);
    const first=r.plans.totality.platforms[0];expect(r.set.world.get(first.x,first.y-1,first.z)).toBe(AIR);
    r.restoreCloudWins(['koala','lion']);expect(r.plans.floors.length).toBe(2);
    r.restoreCloudWins(CLOUD_ORDER);expect(r.fiveWon).toBe(true);
    expect(r.set.world.get(first.x,first.y-1,first.z)).not.toBe(AIR);expect(gift).not.toHaveBeenCalled();expect(cb).not.toHaveBeenCalled();
  });
  it('swims in actual world water inside a contained basin only, removes it on exit and preserves the substrate',()=>{
    const fork=(...p:(string|number)[])=>new Rng(p.length),f=new CloudSanctuaries(fork);
    f.revealAfter(1);f.revealAfter(2);
    const w=new SkyWorld(f.layout());const b=f.floors[2].y0;
    const dry=()=>expect(w.elemAt(140,b+29,128)).toBe(0);
    dry();f.flooded=true;w.replaceLayout(f.layout(),f.waterShapes());
    expect(elemKind(w.elemAt(140,b+29,128))).toBe(EL_WATER);expect(inBasinWater(140,b+29,128)).toBe(true);
    for(const [x,y,z] of [[156,b+1,128],[128,b-1,128],[128,b+34,128],[154,b+1,154]]) expect(w.elemAt(x,y,z)).toBe(0);
    f.flooded=false;w.replaceLayout(f.layout(),f.waterShapes());dry();
  });
  it('only a jump off the historical last checkpoint with all five victories starts the Sun ride',()=>{
    const {r,h}=setup();
    r.restoreCloudWins(CLOUD_ORDER);
    const testHost=h.player(),b=testHost.body;h.player=()=>testHost;
    h.enterUnity=()=>r.enterUnity();
    const last=r.plans.totality.platforms.at(-1)!,sun=r.plans.totality.sun;
    const threshold=(r as unknown as {threshold:{update(dt:number):void}}).threshold;
    Object.assign(b,{x:sun.x,y:sun.y,z:sun.z,onGround:false,vy:1});
    threshold.update(.016);expect(r.enteredUnity).toBe(false);
    Object.assign(b,{x:last.x+.5,y:last.y,z:last.z+.5,onGround:true,vy:0});
    threshold.update(.016);
    Object.assign(b,{onGround:false,vy:1});threshold.update(.016);
    Object.assign(b,{x:sun.x,y:sun.y,z:sun.z});threshold.update(.016);
    expect(r.enteredUnity).toBe(true);expect(r.ascension.started).toBe(true);
  });
});

import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { MAT, AIR } from '../src/content/materials';
import { ITEM_BY_ID } from '../src/content/items';
import { elemKind, EL_WATER } from '../src/content/elements';
import { Rng } from '../src/core/rng';
import { ActorRegistry } from '../src/entities/actors';
import { SkyWorld } from '../src/sky/world/sky-world';
import { SkyRealm } from '../src/sky/sky-realm';
import { CLOUD_ORDER, CloudSanctuaries, cloudPracticeLanding, inBasinWater, stairAfter } from '../src/sky/floors/cloud-sanctuaries';
import { DEITIES } from '../src/sky/creatures/deities';
import { buildSkyLayout } from '../src/sky/layout';
import { CROWN_Y, SKY_AXIS } from '../src/sky/floors/tree';
import { walkRoute, type Waypoint } from './helpers/walker';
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


function setup(savedCloudWins: readonly string[] = []) {
  const reg=new ActorRegistry();reg.setRealm('sky');
  const h=fakeHost(reg),gift=vi.fn();h.gift=gift;
  const r=SkyRealm.create(h,new THREE.Group(),layout=>({world:new SkyWorld(layout)} as unknown as SkyRealmSet),true,savedCloudWins);
  h.world=()=>r.set.world;h.hazards=()=>({} as ReturnType<SkyHost['hazards']>);
  return {r,h,gift};
}
describe('generation 57: cloud sanctuaries',()=>{
  it('starts in the Panda sanctuary; each authentic positive victory reveals exactly one guardian and a natural cloud staircase',()=>{
    const {r,h,gift}=setup(); const w=r.set.world,won=vi.fn();r.onCloudWin=won;
    expect(r.plans.floors.map(f=>f.animal)).toEqual(['panda']);
    expect(r.creatures.all().map(a=>a.animal)).toEqual(['panda']);
    const {x,y,z} = r.plans.tree.deck;
    expect(w.base(x,y-1,z)).not.toBe(AIR);
    expect(w.base(x,y,z)).toBe(AIR);
    expect(w.base(x,y+1,z)).toBe(AIR);
    expect(w.get(132,31,162)).toBe(AIR);
    for(const [i,name] of CLOUD_ORDER.entries()){
      const n=(i+1) as FloorIndex,a=r.creatures.all().find(a=>a.animal===name)!;
      expect(r.fiveWon).toBe(false);r.creatures.update(.01,n);
      const player=h.player();h.player=()=>({...player,eye:{x:a.body.x,y:a.body.y+1,z:a.body.z}});
      const touch=(force=15)=>r.creatures.touch(a.id,'positive',true,a.body,'intent',force);
      touch(15); expect(a.hits).toBe(15);
      touch(30); expect(a.hits).toBe(45);
      for(let j=3;j<DEITIES[name].hits / 15-1;j++)touch();
      expect(r.plans.floors.length).toBe(n);
      expect(gift).toHaveBeenCalledTimes(i);
      touch();
      const p=cloudPracticeLanding(n), gx=Math.floor(p.x), gz=Math.floor(p.z);
      expect(w.base(gx,p.y-1,gz)).toBe(MAT.cloud);
      expect(w.base(gx,p.y,gz)).toBe(AIR);
      expect(w.base(gx,p.y+1,gz)).toBe(AIR);
      expect(gift).toHaveBeenLastCalledWith(DEITIES[name].won.gift,p.x,p.y,p.z,true);
      touch();
      expect(gift).toHaveBeenCalledTimes(i+1);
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
    r.restoreCloudWins(['panda','lion']);expect(r.plans.floors.length).toBe(2);
    r.restoreCloudWins(CLOUD_ORDER);expect(r.fiveWon).toBe(true);
    for (const a of r.creatures.all().filter(a => a.role === 'deity')) expect(a.hits).toBe(DEITIES[a.animal].hits);
    expect(r.set.world.get(first.x,first.y-1,first.z)).not.toBe(AIR);expect(gift).not.toHaveBeenCalled();expect(cb).not.toHaveBeenCalled();
  });
  it('keeps a legacy Koala-first winning prefix and does not give a claimed practice again',()=>{
    const wins=['koala','panda','elephant'];
    const {r,gift}=setup(wins);
    r.restoreCloudWins(wins,['guarding-the-centre','like-water']);
    expect(r.plans.floors.map(f=>f.animal)).toEqual(['koala','panda','elephant','lion']);
    expect(r.creatures.all().filter(a=>a.side==='ally').map(a=>a.animal)).toEqual(wins);
    r.restoreCloudWins(wins,['guarding-the-centre','like-water']);
    // The host queues rewards until its first update in the sky.
    const queued=(r as unknown as {pendingGifts: unknown[]}).pendingGifts;
    expect(queued).toEqual([{id:'self-distancing',...cloudPracticeLanding(2)}]);
    expect(gift).not.toHaveBeenCalled();
  });
  it('connects each of the five stair arcs with solid footings, clearance and one-block rises', () => {
    const f = new CloudSanctuaries((...p) => new Rng(p.length * 7 + 1));
    expect(f.plans.tree.trunkRadius(f.halls[0].y0)).toBeGreaterThan(0);
    for (const n of [1, 2, 3, 4, 5] as const) f.revealAfter(n);
    const world = new SkyWorld(f.layout());
    expect(f.plans.tree.trunkRadius(CROWN_Y - 1)).toBeGreaterThan(0);
    expect(f.plans.tree.trunkRadius(CROWN_Y)).toBe(0);
    expect(f.plans.tree.trunkRadius(f.plans.totality.platforms[0].y)).toBe(0);

    const walkable = (x: number, y: number, z: number) => world.base(x, y - 1, z) !== AIR &&
      world.base(x, y, z) === AIR && world.base(x, y + 1, z) === AIR;
    for (const [i, gate] of f.gates.entries()) {
      const n = i + 1, tusk = f.floors[2].route.at(-1)!;
      const start = n === 3 ? [tusk.x, tusk.y, tusk.z] as const : [gate.x, gate.y + 1, gate.z] as const;
      const end = stairAfter(n).at(-1)!;
      if (end.k !== 'box') throw Error('last stair must have a landing');
      const p = f.plans.totality.platforms[0];
      // At other islands the inner edge of the landing joins their arena; on the
      // last ascent follow the connecting bridge all the way to Totality's first platform.
      const goal = (x: number, y: number, z: number) => n === 5 ?
        x === p.x && y === p.y && z === p.z : y === end.y1 + 1 &&
        x >= end.x0 && x <= end.x1 && z >= end.z0 && z <= end.z1 &&
        Math.hypot(x - SKY_AXIS.x, z - SKY_AXIS.z) <= 29;
      // Search actual world cells on the surface, allowing normal one-block jumps,
      // never a jump across an unsupported cell or through the tread above.
      const queue: (readonly [number, number, number])[] = [start];
      const seen = new Set([start.join()]);
      let reached = false;
      expect(walkable(...start), `stair ${n} has walkable starting tread`).toBe(true);
      for (let k = 0; k < queue.length; k++) {
        const [x, y, z] = queue[k];
        if (goal(x, y, z)) { reached = true; break; }
        for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          for (const dy of [0, 1, -1]) {
            const nx = x + dx, ny = y + dy, nz = z + dz;
            const key = `${nx},${ny},${nz}`;
            if (seen.has(key) || ny < start[1] - 1 || ny > Math.max(end.y1 + 1, n === 5 ? p.y : 0)) continue;
            if (dy === 1 && world.base(x, y + 2, z) !== AIR) continue;
            if (dy === -1 && world.base(nx, y + 1, nz) !== AIR) continue;
            if (!walkable(nx, ny, nz)) continue;
            seen.add(key);
            queue.push([nx, ny, nz]);
          }
        }
      }
      expect(reached, `stair ${n} reaches its destination`).toBe(true);
    }
  });

  it('opens a dry walkable inner ramp to the Elephant stair only after its victory, including restored wins', () => {
    for (const restored of [false, true]) {
      const wins = restored ? ['koala', 'panda', 'elephant'] : ['panda', 'koala', 'elephant'];
      const {r,h,gift}=setup(restored ? wins : []);
      r.restoreCloudWins(wins.slice(0, 2));
      const w=r.set.world, base=r.plans.floors[2].y0, {x,z}=SKY_AXIS;
      const start = {x:x-3.5,y:base+26,z:z-3.5};
      const route: Waypoint[] = [{x:x-4.5,y:base+26,z:z-4.5}];
      for (let i=1;i<=9;i++) route.push({x:x-4.5,y:base+26+i,z:z-5-2*i+0.5});
      route.push({x:x-4.5,y:base+35,z:z-25.5}, {x:x-4.5,y:base+35,z:z-37.5});
      for(let i=1;i<=3;i++) route.push({x:x-4.5,y:base+35+i,z:z-38-2*i+1.5});
      route.push({x:x-4.5,y:base+38,z:z-46.5}, cloudPracticeLanding(3), {x:x+4.5,y:base+38,z:z-46.5});
      for(let i=1;i<=4;i++) route.push({x:x+4.5,y:base+38+i,z:z-44+2*i-.5});
      route.push({x:x+4.5,y:base+42,z:z-27.5});
      const mid = route[5];
      expect(w.base(Math.floor(mid.x),mid.y-1,Math.floor(mid.z))).toBe(AIR);
      if (restored) r.restoreCloudWins(wins, ['like-water']);
      else {
        const a=r.creatures.all().find(a=>a.role==='deity'&&a.animal==='elephant')!;
        r.creatures.update(.01,3);
        const player=h.player();h.player=()=>({...player,eye:{x:a.body.x,y:a.body.y+1,z:a.body.z}});
        for(let i=0;i<DEITIES.elephant.hits;i++)r.creatures.touch(a.id,'positive',true,a.body,'intent');
        const landing=cloudPracticeLanding(3);
        expect(gift).toHaveBeenLastCalledWith('like-water',landing.x,landing.y,landing.z,true);
      }
      expect(r.plans.floors[3].animal).toBe('lion');
      expect(w.elemAt(Math.floor(mid.x),mid.y,Math.floor(mid.z))).toBe(0);
      for(const point of [start,...route]) {
        const px=Math.floor(point.x),pz=Math.floor(point.z);
        expect(w.get(px,point.y-1,pz), JSON.stringify(point)).not.toBe(AIR);
        expect(w.get(px,point.y,pz), JSON.stringify(point)).toBe(AIR);
        expect(w.get(px,point.y+1,pz), JSON.stringify(point)).toBe(AIR);
        if(point.y<=base+35 && point.z>=z-26) expect(w.get(px,point.y+2,pz), JSON.stringify(point)).toBe(AIR);
      }
      const result=walkRoute((px,py,pz)=>w.solid(px,py,pz),start,route);
      expect(result,JSON.stringify(result)).toMatchObject({ok:true});
      const count=r.plans.layout.shapes.length;
      r.restoreCloudWins(wins,['like-water']);
      expect(r.plans.layout.shapes.length).toBe(count);
    }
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
  it('can persist each guardian gift without replaying on-gain or stack effects', () => {
    for (const animal of CLOUD_ORDER) {
      const gift = ITEM_BY_ID.get(DEITIES[animal].won.gift!)!;
      expect(gift.pools).toEqual({ sky: 1 });
      expect(gift.onGain).toBeUndefined();
      expect(gift.stack).toBeUndefined();
    }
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

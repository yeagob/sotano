import { describe, expect, it } from 'vitest';
import { HARBOUR_RAY } from '../src/game/harbour-ray';
import { HARBOUR_SHARK, HarbourShark, SHARK_PATROL_SECONDS, SHARK_WATER, SHARK_WINDUP } from '../src/game/harbour-shark';
import { saltwater } from '../src/game/harbour-ray';
import { EL_WATER, elemKind } from '../src/content/elements';
import { mix32 } from '../src/core/seed';
import { RunRandom } from '../src/core/rng';
import type { Enemy } from '../src/enemies/types';
import { Mountains } from '../src/world/mountains';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { outerLandmarkFactoryForRun } from '../src/world/outer-landmark-content';
import { PORT_DIVE } from '../src/world/port-apnea';
import { bodySweepHits, boxHits, type Body } from '../src/physics/voxel-collide';

function reef() {
  let swimmer = { x: 0, y: 1, z: 0 }, actor: Enemy | undefined;
  let terrain: (x: number, y: number, z: number) => boolean = () => true;
  let spawns = 0, removes = 0, probes = 0, bites = 0, wakes = 0;
  const cues: string[] = [];
  const shark = new HarbourShark(0, 0, 0, -1, {
    wet: (x, y, z) => { probes++; return y > -9 && y <= 0.94 && terrain(x, y, z); },
    spawn: at => {
      spawns++;
      actor = {
        body: { ...at, h: HARBOUR_SHARK.size[1], hw: HARBOUR_SHARK.size[0], vx: 0, vy: 0, vz: 0 },
        alive: true, speed: HARBOUR_SHARK.speed, faction: 'neutral', flash: 0, frozen: 0, thaw: 0,
      } as Enemy;
      return actor;
    },
    remove: () => { removes++; },
    touch: () => { bites++; },
    announce: () => { cues.push('spawn'); },
    warn: () => { cues.push('windup'); },
    surge: () => { cues.push('charge'); },
    wake: () => { wakes++; },
  });
  const wait = (time: number) => { for (let i = 0; i < Math.round(time * 120); i++) shark.update(1 / 120, swimmer, 1.8, 1.6); };
  const stand = (x: number, y: number, z: number) => { swimmer = { x, y, z }; };
  const provoke = (d = 3.8) => {
    stand(-45, 3, 21); wait(1.35);
    const e = actor!, b = e.body, f = e.face!;
    const target = { x:b.x + Math.sin(f)*d, y:b.y+b.h*.5-.9, z:b.z + Math.cos(f)*d };
    stand(target.x,target.y,target.z);
    for(let i=0;i<80&&e.state!=='windup';i++) wait(1/120);
    expect(e.state).toBe('windup');
    return { e, target, f };
  };
  return { shark, wait, stand, provoke, obstruct: (fn: typeof terrain) => { terrain = fn; },
    status: () => ({ actor, spawns, removes, bites, probes, cues, wakes }) };
}

describe('the giant harbour shark', () => {
  it('finds the complete unedited wet lane in 32 real west-coast generations', () => {
    const {u0,u1,w0,w1,d0,d1} = SHARK_WATER;
    const {sx,sz}=WORLD_SIZE;
    for (let i=0;i<32;i++) {
      const r=new RunRandom(mix32(i),53);
      const t=new Mountains(r.fork('mountains'),sx>>1,sz>>1,SURFACE_Y,WORLD_SIZE,outerLandmarkFactoryForRun(r));
      const {x,z}=t.biomes.village;
      for (let u=u0;u<=u1;u++)for(let w=w0;w<=w1;w++)for(let d=d0;d<=d1;d++)
        expect(saltwater(t,(x,y,z)=>!t.block(x,y,z)&&elemKind(t.elemAt(x,y,z))===EL_WATER,x-u,SURFACE_Y+d,z+w),
          `seed ${i} local ${u},${d},${w}`).toBe(true);
    }
  });

  it('patrols a repeatable visible oval within the native pocket, does not hunt from dry or wading poses, and costs no checks at distance', () => {
    const r=reef(); r.wait(40);
    expect(r.status().probes).toBe(0);
    r.stand(-43,3,17); r.wait(SHARK_PATROL_SECONDS);
    const initial=r.status().actor!, positions: [number,number][]=[];
    for (let i=0;i<36;i++) {
      r.wait(1/3);
      const b=initial.body;
      positions.push([b.x,b.z]);
      expect(b.z-b.hw).toBeGreaterThan(PORT_DIVE.mouth);
      expect(b.y+b.h).toBeLessThan(.94);
    }
    const span=(axis:0|1)=>Math.max(...positions.map(a=>a[axis]))-Math.min(...positions.map(a=>a[axis]));
    expect(span(0)).toBeGreaterThan(2.4); expect(span(1)).toBeGreaterThan(2.4);
    expect(r.status().wakes).toBeGreaterThan(10);
    expect(r.status().cues).toEqual(['spawn']);
    r.stand(-43,-.1,17); r.wait(3);
    expect(r.status().cues).toEqual(['spawn']);
    expect(r.status().bites).toBe(0);
    r.stand(0,1,0); r.wait(1);
    expect(r.status().removes).toBe(1);
  });

  it('shows a real warning, commits to a single line and pauses after a bite or dodge', () => {
    const straight=reef(); straight.provoke(3.35);
    straight.wait(SHARK_WINDUP-.06);
    expect(straight.status().bites).toBe(0);
    straight.wait(.95);
    expect(straight.status().cues).toEqual(['spawn','windup','charge']);
    expect(straight.status().bites).toBe(1);
    straight.wait(1.6); expect(straight.status().bites).toBe(1);
    const dodge=reef(), {target,f}=dodge.provoke(3.35);
    dodge.stand(target.x-2.6*Math.cos(f),target.y,target.z+2.6*Math.sin(f));
    dodge.wait(SHARK_WINDUP+1);
    expect(dodge.status().cues).toContain('charge');
    expect(dodge.status().bites).toBe(0);
  });

  it('does not track a swimmer behind a dry wall or into the cave', () => {
    const p=reef(), {e,target}=p.provoke(3.5);
    const wall=Math.floor((e.body.z+target.z)*.5);
    p.obstruct((_x,_y,z)=>Math.floor(z)!==wall);
    p.wait(SHARK_WINDUP+1.5);
    expect(p.status().bites).toBe(0);
    p.stand(-37,-6,PORT_DIVE.mouth-1); p.wait(SHARK_PATROL_SECONDS);
    expect(p.status().bites).toBe(0);
    expect(p.status().actor!.body.z-p.status().actor!.body.hw).toBeGreaterThan(PORT_DIVE.mouth);
  });

  it('rejects the exact placed corner between clear endpoints, and allows a genuinely clear adjacent sweep', () => {
    const r=reef();
    const stone=(x:number,y:number,z:number)=>Math.floor(x)===-43&&Math.floor(y)===-1&&Math.floor(z)===14;
    r.obstruct((x,y,z)=>!stone(x,y,z));
    const b={x:-39.39,y:-1.68,z:17.72,hw:2.68,h:2.25,vx:0,vy:0,vz:0,onGround:false};
    const reject={x:-39.28,y:-1.68,z:17.61}, nearby={x:-39.28,y:-1.68,z:17.83};
    expect(boxHits(stone,b.x,b.y,b.z,b.hw,b.h)).toBe(false);
    expect(boxHits(stone,reject.x,reject.y,reject.z,b.hw,b.h)).toBe(false);
    expect(boxHits(stone,(b.x+reject.x)*.5,b.y,(b.z+reject.z)*.5,b.hw,b.h)).toBe(true);
    const e={body:b} as Enemy, asTest = r.shark as unknown as {
      move(actor: Enemy, to: {x:number;y:number;z:number}, speed: number, dt: number): boolean;
    };
    expect(asTest.move(e,reject,6.1,.03)).toBe(false);
    expect([b.x,b.y,b.z]).toEqual([-39.39,-1.68,17.72]);
    expect(asTest.move(e,nearby,6.1,.03)).toBe(true);
    expect([b.x,b.y,b.z]).toEqual([nearby.x,nearby.y,nearby.z]);
    expect(e.swimTail).not.toBe(0);
  });

  it('also sweeps a torso diagonally across a raised voxel, not merely in its starting or ending layer', () => {
    const body: Body={x:.5,y:.44,z:.5,hw:.25,h:.55,vx:0,vy:0,vz:0,onGround:false};
    const overhang=(x:number,y:number,z:number)=>x===0&&y===1&&z===0;
    expect(boxHits(overhang,body.x,body.y,body.z,body.hw,body.h)).toBe(false);
    expect(boxHits(overhang,1.4,.60,.5,body.hw,body.h)).toBe(false);
    expect(bodySweepHits(overhang,body,1.4,.60,.5)).toBe(true);
    expect(bodySweepHits(overhang,body,1.4,.38,.5)).toBe(false);
  });

  it('freezing halts it and clears the warning; defeat holds for that visit without a save field', () => {
    const r=reef(), {e}=r.provoke();
    const start=[e.body.x,e.body.y,e.body.z];
    e.frozen=.5; e.flash=.15;
    r.wait(.45);
    expect([e.body.x,e.body.y,e.body.z]).toEqual(start);
    expect(e.flash).toBe(0);
    r.wait(.08);
    expect(e.frozen).toBe(0); expect(e.thaw).toBeGreaterThan(2.8);
    expect(r.status().bites).toBe(0);
    e.alive=false; r.wait(4);
    expect(r.status().spawns).toBe(1);
    r.stand(0,1,0);r.wait(.1);r.stand(-43,3,21);r.wait(1);
    expect(r.status().spawns).toBe(2);
  });
});

describe('the second shark habitat', () => {
  it('can spawn its complete body in the natural water of the outer lane', () => {
    for (const seed of [0, 42, 0xbeef]) {
      const r = new RunRandom(seed, 53), { sx, sz } = WORLD_SIZE;
      const t = new Mountains(r.fork('mountains'), sx >> 1, sz >> 1, SURFACE_Y, WORLD_SIZE, outerLandmarkFactoryForRun(r));
      const {x,z} = t.biomes.village;
      let spawned = 0;
      const shark = new HarbourShark(x, z + 25, SURFACE_Y, -1, {
        wet: (x,y,z) => saltwater(t,(x,y,z) => !t.block(x,y,z) && elemKind(t.elemAt(x,y,z)) === EL_WATER,x,y,z),
        spawn: pos => { spawned++; return {body:{...pos,h:HARBOUR_SHARK.size[1],hw:HARBOUR_SHARK.size[0]},alive:true,faction:'neutral'} as Enemy; },
        remove: () => {}, touch: () => {}, announce: () => {}, warn: () => {}, surge: () => {},
      });
      shark.update(.1,{x:x-43,y:SURFACE_Y,z:z+44},1.8,1.6);
      expect(spawned, `seed ${seed}`).toBe(1);
    }
  });
});

it('streams the nearby reef rays in natural coastal water from the same vicinity', async () => {
  const { HarbourReefs } = await import('../src/game/harbour-ray');
  for (const seed of [0,42,0xbeef]) {
    const r = new RunRandom(seed,53), {sx,sz}=WORLD_SIZE;
    const t = new Mountains(r.fork('mountains'),sx>>1,sz>>1,SURFACE_Y,WORLD_SIZE,outerLandmarkFactoryForRun(r));
    const {x,z}=t.biomes.village;
    const actors: Enemy[]=[];
    const reefs = new HarbourReefs(x,z,SURFACE_Y,{
      wet:(x,y,z)=>saltwater(t,(x,y,z)=>!t.block(x,y,z)&&elemKind(t.elemAt(x,y,z))===EL_WATER,x,y,z),
      spawn: pos => {const e={body:{...pos,h:.42,hw:.85},alive:true,faction:'neutral',scale:1,flash:0,frozen:0,thaw:0} as Enemy; actors.push(e);return e;},
      remove:()=>{},touch:()=>{},warn:()=>{},
    },-1);
    for (let i=0;i<60;i++) reefs.update(1/60,{x:x-45,y:SURFACE_Y-3,z:z},1.7);
    // at least the two oldest reefs stream; the later ones only where the seed's native water reaches them
    expect(actors.length,`seed ${seed}`).toBeGreaterThanOrEqual(2);
    expect(actors.length,`seed ${seed}`).toBeLessThanOrEqual(RAY_REEFS.length);
  }
});

import { SHARK_LANES, RAY_REEFS } from '../src/game/marine-habitats';
it('streams more independently occupied G56 habitats across native water without changing the cave', async () => {
  const { HarbourReefs } = await import('../src/game/harbour-ray');
  for (const seed of [0,42,0xbeef]) {
    const r = new RunRandom(seed,56), { sx, sz } = WORLD_SIZE;
    const t = new Mountains(r.fork('mountains'), sx>>1,sz>>1,SURFACE_Y,WORLD_SIZE,outerLandmarkFactoryForRun(r));
    const {x,z} = t.biomes.village;
    const wet = (a:number,b:number,c:number) => saltwater(t,(a,b,c)=>!t.block(a,b,c)&&elemKind(t.elemAt(a,b,c))===EL_WATER,a,b,c);
    const seen=new Set<string>(), alive =new Set<Enemy>();
    function visit(id:string, def:typeof HARBOUR_SHARK, pos:{x:number;y:number;z:number}) {
      seen.add(id);
      const e={body:{...pos,h:def.size[1],hw:def.size[0]},alive:true,faction:'neutral',scale:1,flash:0,frozen:0,thaw:0} as Enemy;
      alive.add(e);return e;
    }
    const seals = {wet,remove:(e:Enemy)=>{alive.delete(e);},touch:()=>{},warn:()=>{},announce:()=>{},surge:()=>{}};
    const sharks=SHARK_LANES.map(([u,w],i)=>new HarbourShark(x-u,z+w,SURFACE_Y,-1,{...seals,spawn:pos=>visit('shark'+i,HARBOUR_SHARK,pos)}));
    const rays=new HarbourReefs(x,z,SURFACE_Y,{...seals,spawn:(pos,i)=>visit('ray'+i,HARBOUR_RAY,pos)},-1);
    let peak=0;
    for(const direction of [1,-1]) for(const u of [38,48,57]) for(let w=-45;w<=55;w++) {
      const p={x:x-u,y:SURFACE_Y-1,z:z+w*direction};
      for(let j=0;j<3;j++){rays.update(.1,p,1.7);for(const shark of sharks) shark.update(.1,p,1.7,1.6);}
      peak=Math.max(peak,alive.size);
    }
    expect([...seen].filter(i=>i.startsWith('shark')).length,`seed ${seed}`).toBe(5);
    expect([...seen].filter(i=>i.startsWith('ray')).length,`seed ${seed}`).toBeGreaterThanOrEqual(6);
    expect(peak).toBeGreaterThanOrEqual(5);
    expect(peak).toBeLessThanOrEqual(RAY_REEFS.length+SHARK_LANES.length);
    const far={x:x+500,z:z+500,y:SURFACE_Y}; rays.update(.1,far,1.7);
    for(const shark of sharks) shark.update(.1,far,1.7,1.6);
    expect(alive.size).toBe(0);
  }
}, 90000);

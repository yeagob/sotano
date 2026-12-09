import { describe, expect, it } from 'vitest';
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
    cue: (_, phase) => cues.push(phase),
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
      const t=new Mountains(r.fork('mountains'),sx>>1,sz>>1,SURFACE_Y,WORLD_SIZE,outerLandmarkFactoryForRun(r),53);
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

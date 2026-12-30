import { describe, it, expect } from 'vitest';
import { Player, type PlayerMedium } from '../src/entities/player';
import { computeStats } from '../src/core/stats';
import { DASH_TIME } from '../src/entities/dash';
import { DoubleTap, DoubleFlick, dashDirectionHeld, type DashDir, type TouchDashHold } from '../src/input/gestures';
import type { Input } from '../src/input/input';

const DT = 1 / 60;
const dry: PlayerMedium = { feet: null, head: null };
const dirs = { forward: [0,1], back:[0,-1], left:[-1,0], right:[1,0] } as const;

function rig(wall?: number) {
  const p = new Player();
  p.spawnAt(0.5, 50, 0.5);
  p.yaw = -Math.PI / 2;
  const stats = computeStats([{stat:'dash',layer:'add',value:1,source:'test'}]);
  const solid = (x:number,y:number) => y < 0 || (wall !== undefined && x === wall);
  if(wall !== undefined) stats.wallJumps = 1;
  let gesture: DashDir | null = null;
  const state = {
    hit: (a:string) => a === 'dash' && gesture !== null,
    get dashDir() { return gesture; },
    move: { x:0,y:0 },
    touchDashHeld: null as TouchDashHold | null,
    held: () => false, lookDX:0,lookDY:0,sensitivity:1,
  };
  const hooks = {jump:(v:number)=>v,land:()=>{},bump:()=>0};
  const frame = (dir:DashDir|null=null) => {
    gesture=dir;
    p.update(DT,state as unknown as Input,stats,solid,hooks,dry);
    gesture=null;
  };
  const hold = (dir: DashDir|null) => {
    const [x,y] = dir === null ? [0,0] : dirs[dir];
    state.move.x=x;state.move.y=y;
  };
  const frames = (n:number) => {for(let i=0;i<n;i++)frame();};
  const speed = () => Math.hypot(p.body.vx,p.body.vz);
  frame();
  return {p,state,frame,frames,hold,speed};
}

describe('Irimi sustained travel follows the held initiation direction', () => {
  it.each(Object.keys(dirs) as DashDir[])('keeps 25 blocks/s while %s is held, then stops on the first released frame', dir => {
    const r=rig();
    r.hold(dir);r.frame(dir);r.frames(65);
    expect(r.p.airTravelActive).toBe(true);
    expect(r.speed()).toBeCloseTo(25);
    expect(r.p.invulnT).toBe(0);
    const y=r.p.body.y, vy=r.p.body.vy;
    r.hold(null);r.frame();
    expect(r.p.airTravelActive).toBe(false);
    expect(r.speed()).toBe(0);
    expect(r.p.dashAge).toBe(Infinity);
    expect(r.p.dashDir).toBe(null);
    expect(r.p.dashAirUsed).toBe(true);
    expect(r.p.body.y).toBeLessThan(y);
    expect(r.p.body.vy).toBeLessThanOrEqual(vy);
    r.hold(dir);r.frames(4);
    expect(r.p.dashStarted).toBe(false);
    expect(r.speed()).toBeLessThan(5);
    r.frame(dir);
    expect(r.p.dashStarted).toBe(false);
  });

  it('release during the initial impulse does not sustain or rearm even if the direction is held again', () => {
    const r=rig();r.hold('forward');r.frame('forward');
    const start=r.p.body.x;
    expect(r.p.dashStarted).toBe(true);
    r.hold(null);r.frame();r.hold('forward');
    r.frames(Math.ceil(DASH_TIME/DT)-2);
    expect(r.p.body.x-start).toBeGreaterThan(3);
    expect(r.p.airTravelActive).toBe(false);
    expect(r.p.dashT).toBe(0);
    expect(r.p.dashAirUsed).toBe(true);
    r.frames(3);expect(r.speed()).toBeLessThan(5);
  });

  it('changing movement direction exits immediately, but the diagonal containing the original direction holds', () => {
    const r=rig();r.hold('forward');r.frame('forward');r.frames(20);
    r.state.move.x=Math.SQRT1_2;r.state.move.y=Math.SQRT1_2;r.frame();
    expect(r.p.airTravelActive).toBe(true);
    r.hold('right');r.frame();
    expect(r.p.airTravelActive).toBe(false);
    expect(r.speed()).toBeLessThan(5);
    expect(r.p.body.vz).toBeGreaterThan(0);
    expect(r.p.dashAge).toBe(Infinity);
  });

  it('a fresh wall contact keeps the real recharge, but merely holding never starts a second dash', () => {
    const r=rig(8);r.hold('forward');r.frame('forward');
    for(let i=0;i<60&&r.p.dashAirUsed;i++)r.frame();
    expect(r.p.dashAirUsed).toBe(false);
    expect(r.p.dashCool).toBe(0);
    r.frames(12);expect(r.p.dashStarted).toBe(false);
    r.hold(null);r.frame();
    expect(r.p.airTravelActive).toBe(false);
    expect(r.p.dashAirUsed).toBe(false);
    r.hold('back');r.frame('back');r.frames(15);
    expect(r.p.airTravelActive).toBe(true);
    expect(r.p.dashAirUsed).toBe(true);
    expect(r.p.body.vx).toBeCloseTo(-25);
  });

  it('a release observed during pause cannot rearm when the direction is pressed again before resume',()=>{
    const r=rig();r.hold('forward');r.frame('forward');r.frames(20);
    const x=r.p.body.x;
    r.hold(null);r.p.endDashFeel(r.state as unknown as Input);
    expect(r.p.body.x).toBe(x);
    r.hold('forward');r.frame();
    expect(r.p.airTravelActive).toBe(false);
    expect(r.speed()).toBeLessThan(5);
    expect(r.p.dashAirUsed).toBe(true);
  });

  it('landing resets stock and stops sustained travel while direction stays held', () => {
    const r=rig();r.hold('forward');r.frame('forward');
    for(let i=0;i<300&&!r.p.body.onGround;i++)r.frame();
    expect(r.p.body.onGround).toBe(true);
    expect(r.p.airTravelActive).toBe(false);
    r.frame();expect(r.p.dashAirUsed).toBe(false);expect(r.speed()).toBeLessThan(5);
  });

  it('keyboard double tap and stick double flick feed the same direction hold', () => {
    const r=rig(), k=new DoubleTap(), f=new DoubleFlick();
    expect(k.press('forward',0)).toBe(null);
    r.hold('forward');r.frame(k.press('forward',.1));r.frames(20);
    expect(r.speed()).toBeCloseTo(25);
    r.hold(null);r.frame();expect(r.speed()).toBe(0);

    const pad=rig();
    f.update(.95,0,0);f.update(0,0,.1);
    pad.hold('right');pad.frame(f.update(.95,0,.2));pad.frames(20);
    expect(pad.speed()).toBeCloseTo(25);
    pad.hold(null);pad.frame();expect(pad.speed()).toBe(0);
  });

  it.each([false,true])('touch body or swipe hold stops on lifted finger, even if a joystick remains held (stick=%s)', stick=>{
    const r=rig();
    r.state.touchDashHeld={id:1,dir:'forward',stick};
    if(stick)r.hold('forward');
    r.frame('forward');r.frames(20);
    expect(r.p.airTravelActive).toBe(true);
    expect(r.speed()).toBeCloseTo(25);
    r.state.touchDashHeld=null;r.frame();
    expect(r.p.airTravelActive).toBe(false);
    expect(r.speed()).toBeLessThan(5);
  });

  it('a touch dash started with a joystick stops on neutral or changed joystick direction',()=>{
    const r=rig();r.state.touchDashHeld={id:2,dir:'left',stick:true};
    r.hold('left');r.frame('left');r.frames(20);
    expect(r.speed()).toBeCloseTo(25);
    r.hold(null);r.frame();
    expect(r.p.airTravelActive).toBe(false);
    expect(r.speed()).toBe(0);
  });

  it('direction check tolerates diagonal tie but rejects neutral, opposing or dominant other direction',()=>{
    expect(dashDirectionHeld('forward',0,0)).toBe(false);
    expect(dashDirectionHeld('forward',Math.SQRT1_2,Math.SQRT1_2)).toBe(true);
    expect(dashDirectionHeld('forward',.9,.4)).toBe(false);
    expect(dashDirectionHeld('right',-.9,.2)).toBe(false);
    expect(dashDirectionHeld('forward',0,0,{id:5,dir:'forward',stick:false})).toBe(true);
  });
});

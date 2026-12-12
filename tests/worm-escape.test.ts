import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { BASE_STATS } from '../src/core/stats';
import { Player, type PlayerHooks, type PlayerMedium } from '../src/entities/player';
import { SandWorm, WORM, type WormBody, type WormSegment } from '../src/entities/sand-worm';
import { wormReleaseImpulse } from '../src/entities/worm-escape';
import { AIR, MAT } from '../src/content/materials';
import type { Input } from '../src/input/input';
import { bodySweepHits, boxHits } from '../src/physics/voxel-collide';
import { SandFall } from '../src/world/sand-fall';

const DT = 1 / 60;
const GROUND = 20;
const base = (x = .5, z = .5): WormBody => ({ x, y: GROUND, z, vx: 0, vy: 0, vz: 0, hw: .3, h: 1.8, onGround: true });
const ground = (_x: number, y: number) => y < GROUND;
const input = (jump = false, x = 0, y = 0) => ({
  move: { x, y }, lookDX: 0, lookDY: 0, sensitivity: .0022, held: () => false,
  hit: (name: string) => jump && name === 'jump', dashDir: null,
}) as unknown as Input;
const dry: PlayerMedium = { feet: null, head: null };
const hooks: PlayerHooks = { jump: v => v, land: () => {}, bump: v => v };

function rig(solid = (_x: number, _y: number, _z: number) => false, arch = false) {
  const rand = new Rng(53);
  const w = new SandWorm({
    ground: () => GROUND, random: () => rand.next(), crack: () => {}, solidTerrain: solid,
    ...(arch ? { habitat: () => true } : {}),
  }, 0, 0);
  const b = base();
  let elapsed = 0;
  while (w.state !== 'cruise' && (elapsed += DT) < 70) w.update(DT, b, true);
  expect(w.state).toBe('cruise');
  return w;
}

describe('the worm cannot chew or pin a player continuously (#898)', () => {
  for (const flank of [-1, 1]) {
    it(`launches up and 4–5 blocks toward flank ${flank} with the real Player and unchanged terrain collision`, () => {
      const p = new Player();
      Object.assign(p.body, base());
      const v = wormReleaseImpulse(p.body, 1, 0, flank, ground);
      p.push(v.x, v.y, v.z);
      expect(v.x).toBeGreaterThan(0);
      expect(v.z * flank).toBeGreaterThan(0);
      expect(v.y).toBeGreaterThan(0);
      let moment = 0;
      do {
        p.update(DT, input(), BASE_STATS, ground, hooks, dry);
        expect(boxHits(ground, p.body.x, p.body.y, p.body.z, p.body.hw, p.body.h)).toBe(false);
      } while (!p.body.onGround && (moment += DT) < 2);
      const distance = Math.hypot(p.body.x - .5, p.body.z - .5);
      expect(distance).toBeGreaterThan(4);
      expect(distance).toBeLessThan(5.5);
    });
  }

  it('keeps jaws snapping but only permits one damaging contact until real separation', () => {
    const w = rig();
    let hits = 0, released = false;
    const b = base();
    for (let i = 0; i < 60 * 12; i++) {
      const h = w.segments[0];
      const u = WORM.plate / 2 - .5;
      Object.assign(b, { x: h.x + h.hx * u, z: h.z + h.hz * u, y: h.top - WORM.radius - b.h * .5 });
      w.update(DT, b, true);
      for (const hit of w.hits) if (hit.kind === 'bite') { hits++; released = true; w.releasePlayer(); }
      if (released) {
        expect(w.support(b, false)).toBe('none');
        expect(w.rider).toBeNull();
      }
    }
    expect(hits).toBe(1);
    expect(w.snaps).toBeGreaterThan(5);
    expect(w.releasingPlayer).toBe(true);
    b.x = 1000;
    for (let i = 0; i < 35; i++) w.update(DT, b, false);
    expect(w.releasingPlayer).toBe(false);
    const head = w.segments[0];
    Object.assign(b, { x: head.x, z: head.z, y: head.top, vy: 0 });
    expect(w.support(b, false)).toBe('mounted'); // intentional mounting is still possible
  });

  it('releases a player caught against an undercut wall without moving through it, and they can use Irimi', () => {
    const solid = (x: number, y: number) => ground(x, y) || (x === 5 && y <= 24);
    const w = rig(solid), p = new Player();
    const b = p.body;
    Object.assign(b, base(4.69,.5));
    const jam = () => Object.assign(w.segments[0], { x: .5, z: .5, hx: 1, hz: 0, top: 24, y: 16 });
    let rescue;
    for (let i = 0; i < 15 && !rescue; i++) {
      w.update(DT, b, true);
      jam();
      w.support(b, false);
      expect(b.x).toBeCloseTo(4.69);
      expect(b.y).toBe(20);
      rescue = w.takeRescue();
    }
    expect(rescue).toBeDefined();
    expect(w.releasingPlayer).toBe(true);
    expect(w.takeRescue()).toBeNull();
    p.push(rescue!.x, rescue!.y, rescue!.z);
    // A real dash away from the wall is accepted, and the same worm cannot pin it back.
    p.yaw = Math.PI / 2;
    expect(p.startDash('forward', 1, dry)).toBe(true);
    for (let i = 0; i < 16; i++) {
      p.update(DT, input(), BASE_STATS, solid, hooks, dry);
      w.support(b, false);
      expect(boxHits(solid, b.x, b.y, b.z, b.hw, b.h)).toBe(false);
    }
    expect(b.x).toBeLessThan(1.3);
    expect(w.rider).toBeNull();
  });

  it('a passenger can mount a wild plate in open space but is not carried through a wall', () => {
    const solid = (x: number, y: number) => ground(x,y) || (x === 3 && y <= 25);
    const w = rig(solid), head = w.segments[0], b = base(.5,.5);
    (w.segments as WormSegment[]).splice(1); // isolate the passenger's plate from neighboring contacts
    Object.assign(head, { x: .5, z: .5, hx: 1, hz: 0, top: 24.5, y: 16.5 });
    b.y = 24.5;
    expect(w.support(b,false)).toBe('mounted');
    expect(w.rider?.seg).toBe(0);
    expect(w.carry(b,DT)).toBe(true);
    head.x = 5.5;
    expect(bodySweepHits(solid,b,5.5,24.5,.5)).toBe(true);
    expect(w.carry(b,DT)).toBe(false);
    expect(b.x).toBe(.5); expect(b.y).toBe(24.5);
    expect(w.releasingPlayer).toBe(true);
    expect(w.rider).toBeNull();
    expect(w.takeRescue()!.y).toBeGreaterThan(0);
  });

  it('does not swallow jump inputs during a release, including a Triple Jump', () => {
    const w = rig(), p = new Player(), b = p.body, jumps: number[] = [];
    Object.assign(b, base());
    const tracked = { ...hooks, jump: (v: number, air: number) => { jumps.push(air); return v; } };
    w.releasePlayer();
    const stats = { ...BASE_STATS, airJumps: 2 };
    for (let i = 0; i < 50; i++) {
      p.update(DT, input([0,18,38].includes(i), 1), stats, ground, tracked, dry);
      w.support(b, false);
    }
    expect(jumps).toEqual([0,1,2]);
    expect(b.y).toBeGreaterThan(20);
    expect(w.rider).toBeNull();
  });

  it('holds a falling sand cell out of an occupied escape space, then resumes ordinary settling', () => {
    const cells = new Map<number, number>([[22, MAT.sand], [19, MAT.bedrock]]);
    const world = { get: (_x: number, y: number) => cells.get(y) ?? AIR, set: (_x: number, y: number, _z: number, v: number) => { cells.set(y,v); } };
    const fall = new SandFall();
    fall.changed(world, 0, 21, 0);
    const work = { dt:.05, excavated:()=>{}, settled:()=>{}, keepPlayerGap:true };
    for (let i = 0; i < 20; i++) fall.step(world, undefined, (_x,y) => y === 21, true, work);
    expect(cells.get(22)).toBe(MAT.sand);
    expect(cells.get(21) ?? AIR).toBe(AIR);
    for (let i = 0; i < 5; i++) fall.step(world, undefined, () => false, true, work);
    expect(cells.get(20)).toBe(MAT.sand);
    expect(cells.get(19)).toBe(MAT.bedrock);
  });

  it('arches as a hostile cruiser without changing the tame saddle path', () => {
    const w = rig(undefined, true);
    let minimum = Infinity, maximum = -Infinity;
    for (let i = 0; i < 60 * 16; i++) {
      w.update(DT, null, true);
      const y = w.head.y + WORM.radius;
      minimum = Math.min(minimum,y);
      maximum = Math.max(maximum,y);
    }
    expect(minimum).toBeLessThan(19);
    expect(maximum).toBeGreaterThan(26);
    w.tamed = true;
    for (let i = 0; i < 60 * 4; i++) w.update(DT, null, true);
    expect(w.head.y + WORM.radius).toBeCloseTo(GROUND + WORM.backRise, 1);
  });
});

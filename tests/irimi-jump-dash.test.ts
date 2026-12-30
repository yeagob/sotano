import { describe, it, expect } from 'vitest';
import { Player, type PlayerHooks, type PlayerMedium } from '../src/entities/player';
import { DASH_TIME, irimiDash } from '../src/entities/dash';
import { computeStats } from '../src/core/stats';
import { ELEMENTS, EL_WATER } from '../src/content/elements';
import type { Input } from '../src/input/input';

const dt = 0.01;
const dry: PlayerMedium = { feet: null, head: null };
const floor = (_x: number, y: number) => y < 0;
function rig(copies = 1, solid = floor, frameDt = dt) {
  const p = new Player();
  p.spawnAt(0.5, 0, 0.5);
  p.yaw = -Math.PI / 2;
  const stats = computeStats([{ stat: 'dash', layer: 'add', value: copies, source: 'test' },
    { stat: 'airJumps', layer: 'add', value: 3, source: 'test' }]);
  let pressed = false;
  const move = { x: 0, y: 0 };
  const input = {
    hit: (a: string) => pressed && a === 'jump', held: () => false,
    move, lookDX: 0, lookDY: 0, sensitivity: 1,
  } as unknown as Input;
  const hooks: PlayerHooks = { jump: v => v, land: () => {}, bump: () => 0 };
  function step(jump = false, medium = dry) { pressed = jump; p.update(frameDt, input, stats, solid, hooks, medium); }
  function jump(count: number) {
    step();
    for (let i = 0; i < count; i++) {
      step(true);
      for (let j = 0; j < 11; j++) step();
    }
  }
  return { p, step, jump, stats, hooks, move };
}
const frames = Math.round(DASH_TIME / dt);
const span = (r: ReturnType<typeof rig>, n = frames) => { for (let i = 0; i < n; i++) r.step(); };

// Motion and the combat window are different: the normal speed carries across the flight, regardless of jump count.
describe('Irimi sustained airborne travel', () => {
  it.each([1, 2, 3, 4])('after %s jumps travels at one constant normal Irimi speed without changing the jump arc', jumps => {
    const boost = rig(), control = rig();
    boost.jump(jumps); control.jump(jumps);
    const x = boost.p.body.x;
    boost.move.y = 1;
    expect(boost.p.startDash('forward', 1, dry)).toBe(true);
    expect(boost.p.invulnT).toBe(DASH_TIME);
    span(boost); span(control);
    expect(boost.p.body.x - x).toBeCloseTo(4.5, 8);
    expect(boost.p.body.y).toBeCloseTo(control.p.body.y, 8);
    expect(boost.p.body.vy).toBeCloseTo(control.p.body.vy, 8);
    expect(boost.p.invulnT).toBe(0);
    expect(boost.p.dashT).toBe(0);
    expect(boost.p.airTravelActive).toBe(true);
    const after = boost.p.body.x;
    span(boost, 5); span(control, 5);
    expect(boost.p.body.x - after).toBeCloseTo(1.25, 8);
    expect(boost.p.body.y).toBeCloseTo(control.p.body.y, 8);
    boost.p.dashCool = 0;
    expect(boost.p.startDash('forward', 1, dry)).toBe(false);
  });

  it('starts while falling without a jump and keeps travelling while the direction is held until landing', () => {
    const r = rig(); r.p.spawnAt(0.5, 20, 0.5); span(r, 1);
    expect(r.p.body.vy).toBeLessThan(0);
    r.move.y = 1;
    expect(r.p.startDash('forward', 1, dry)).toBe(true);
    span(r, 100);
    expect(r.p.body.x - 0.5).toBeCloseTo(25, 7);
    expect(r.p.airTravelActive).toBe(true);
    expect(r.p.invulnT).toBe(0);
    let t = 0;
    while (!r.p.body.onGround && t++ < 200) r.step();
    expect(r.p.body.onGround).toBe(true);
    expect(r.p.airTravelActive).toBe(false);
    expect(r.p.body.vx).toBe(0);
    r.move.y = 0;
    const x = r.p.body.x;
    span(r, 50);
    expect(r.p.body.x).toBeCloseTo(x, 8);
    expect(r.p.startDash('forward', 1, dry)).toBe(true);
    span(r);
    expect(r.p.body.x - x).toBeCloseTo(4.5, 8);
  });

  it.each([1 / 60, 1 / 30, 0.05])('keeps 25 blocks/s throughout gentle airborne descent at frame step %s', frameDt => {
    const r = rig(1, floor, frameDt), control = rig(1, floor, frameDt);
    for (const a of [r, control]) { a.p.spawnAt(0.5, 25, 0.5); a.p.float = true; a.step(); }
    r.move.y = 1;
    expect(r.p.startDash('forward', 1, dry)).toBe(true);
    for (let i = 0; i < Math.ceil(1 / frameDt); i++) { r.step(); control.step(); }
    expect(r.p.airTravelActive).toBe(true);
    expect(r.p.body.x - 0.5).toBeCloseTo(25 * Math.ceil(1 / frameDt) * frameDt, 5);
    expect(r.p.body.y).toBeCloseTo(control.p.body.y, 5);
    expect(r.p.body.vy).toBeCloseTo(control.p.body.vy, 5);
    expect(r.p.invulnT).toBe(0);
  });

  it.each([1.2, -1.2])('keeps normal travel speed after a steeply aimed airborne impulse (%s radians)', pitch => {
    const r = rig(); r.p.spawnAt(0.5, 25, 0.5); r.step(); r.p.pitch = pitch; r.move.y = 1;
    expect(r.p.startDash('forward', 1, dry)).toBe(true);
    span(r);
    expect(r.p.body.x - 0.5).toBeCloseTo(4.5 * Math.cos(pitch), 7);
    const x = r.p.body.x;
    span(r, 30);
    expect(r.p.body.x - x).toBeCloseTo(7.5, 7);
    expect(r.p.body.vx).toBeCloseTo(25, 7);
    expect(r.p.airTravelActive).toBe(true);
    expect(r.p.invulnT).toBe(0);
  });

  it('cancelled jump still uses ordinary ground dash; copies retain ordinary rate and cooldown, not jump multipliers', () => {
    const cancelled = rig();
    cancelled.hooks.jump = () => null;
    cancelled.jump(1);
    expect(cancelled.p.body.y).toBe(0);
    expect(cancelled.p.startDash('forward', 1, dry)).toBe(true);
    span(cancelled);
    expect(cancelled.p.body.x).toBeCloseTo(5, 8);
    const capped = rig(999);
    expect(capped.stats.dash).toBe(4);
    capped.jump(4); capped.move.y = 1;
    expect(capped.p.startDash('forward', capped.stats.dash, dry)).toBe(true);
    expect(capped.p.dashCool).toBeCloseTo(0.5);
    span(capped);
    expect(capped.p.body.x - 0.5).toBeCloseTo(5.85, 8);
    const from = capped.p.body.x;
    span(capped, 10);
    expect(capped.p.body.x - from).toBeCloseTo(3.25, 8);
    for (const [pitch, wet] of [[1.45, false], [-1.4, false], [0, true]] as const) {
      expect(irimiDash('forward', 0, pitch, wet, 4, true).displacement)
        .toEqual(irimiDash('forward', 0, pitch, wet, 1, false).displacement);
    }
    const two = rig(2);
    two.step();
    expect(two.p.startDash('forward', 2, dry)).toBe(true);
    expect(two.p.dashCool).toBeCloseTo(0.7);
    span(two);
    expect(two.p.body.x - 0.5).toBeCloseTo(4.95, 8);
  });

  it('stops at a hard wall without tunnelling, false speed streaks or mining beyond the initial strike', () => {
    const hard = 8, soft = 9;
    const r = rig(4, (x, y) => y < 0 || x === hard || x === soft);
    const mined: number[] = [];
    r.hooks.dashBreak = x => { mined.push(x); return x === soft; };
    r.p.spawnAt(0.5, 15, 0.5); r.step(); r.move.y = 1;
    expect(r.p.startDash('forward', 4, dry)).toBe(true);
    span(r, 100);
    expect(r.p.body.x + r.p.body.hw).toBeLessThanOrEqual(hard + 1e-6);
    expect(r.p.dashVelocity.x).toBe(0);
    expect(r.p.airTravelActive).toBe(true); // the remaining flight is still airborne, only the horizontal path has stopped
    expect(mined).not.toContain(hard);
    expect(mined).not.toContain(soft);
  });

  it.each([3, 8])('Wall Jump restores Irimi on new lateral contact at x=%s, even before cooldown ends', wall => {
    const r = rig(1, (x, y) => y < 0 || x === wall); r.stats.wallJumps = 1;
    r.p.spawnAt(0.5, 20, 0.5); r.step(); r.move.y = 1;
    expect(r.p.startDash('forward', 1, dry)).toBe(true);
    for (let i = 0; i < 80 && r.p.dashAirUsed; i++) r.step();
    expect(r.p.dashAirUsed).toBe(false);
    expect(r.p.dashCool).toBe(0);
    while (r.p.dashT > 0) r.step();
    expect(r.p.startDash('forward', 1, dry)).toBe(true);
    span(r, 30);
    expect(r.p.dashAirUsed).toBe(true);
    expect(r.p.dashCool).toBeGreaterThan(0);
    expect(r.p.startDash('back', 1, dry)).toBe(false);
  });

  it('without Wall Jump a lateral collision does not restore Irimi', () => {
    const r = rig(1, (x, y) => y < 0 || x === 3);
    r.p.spawnAt(0.5, 20, 0.5); r.step();
    expect(r.p.startDash('forward', 1, dry)).toBe(true);
    span(r, 30);
    expect(r.p.dashAirUsed).toBe(true);
    expect(r.p.startDash('back', 1, dry)).toBe(false);
  });

  it('a newly attached rope ends the air-travel state without changing the existing intentional dash release', () => {
    const r = rig(); r.p.spawnAt(0.5, 15, 0.5); r.step(); r.move.y = 1;
    expect(r.p.startDash('forward', 1, dry)).toBe(true); span(r);
    r.p.grapple.rope = { cx: 5, cy: 20, cz: 0, mat: 1, ax: 5.5, ay: 19.98, az: 0.5, length: 5 };
    r.step(); expect(r.p.airTravelActive).toBe(false);
  });

  it('water and teleport cancel the sustained state, while aimed up retains its bounded rise', () => {
    const r = rig(); r.p.spawnAt(0.5, 15, 0.5); r.step(); r.move.y = 1;
    expect(r.p.startDash('forward', 1, dry)).toBe(true); span(r);
    const wet: PlayerMedium = { feet: ELEMENTS[EL_WATER], head: null };
    r.step(false, wet); expect(r.p.airTravelActive).toBe(false);
    r.p.spawnAt(0.5, 15, 0.5); r.p.clearStates(); r.step(); r.p.pitch = Math.PI / 2;
    expect(r.p.startDash('forward', 1, dry)).toBe(true);
    const from = r.p.body.y; span(r);
    expect(r.p.body.y - from).toBeCloseTo(3.5, 8);
    span(r, 20); expect(r.p.body.y).toBeLessThan(from + 3.5);
    r.p.spawnAt(0.5, 0, 0.5);
    expect(r.p.airTravelActive).toBe(false); expect(r.p.dashT).toBe(0);
  });
});

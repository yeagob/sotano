import { describe, it, expect } from 'vitest';
import { Player, type PlayerHooks, type PlayerMedium } from '../src/entities/player';
import { DASH_TIME, irimiDash } from '../src/entities/dash';
import { computeStats } from '../src/core/stats';
import type { Input } from '../src/input/input';

const dt = 0.01;
const dry: PlayerMedium = { feet: null, head: null };
const floor = (_x: number, y: number) => y < 0;
function rig(copies = 1, solid = floor) {
  const p = new Player();
  p.spawnAt(0.5, 0, 0.5);
  p.yaw = -Math.PI / 2;
  const stats = computeStats([{ stat: 'dash', layer: 'add', value: copies, source: 'test' },
    { stat: 'airJumps', layer: 'add', value: 3, source: 'test' }]);
  let pressed = false;
  const input = {
    hit: (a: string) => pressed && a === 'jump', held: () => false,
    move: { x: 0, y: 0 }, lookDX: 0, lookDY: 0, sensitivity: 1,
  } as unknown as Input;
  const hooks: PlayerHooks = { jump: v => v, land: () => {}, bump: () => 0 };
  function step(jump = false) { pressed = jump; p.update(dt, input, stats, solid, hooks, dry); }
  function jump(count: number) {
    step();
    for (let i = 0; i < count; i++) {
      step(true);
      for (let j = 0; j < 11; j++) step();
    }
  }
  return { p, step, jump, stats, hooks };
}
const frames = Math.round(DASH_TIME / dt);
const span = (r: ReturnType<typeof rig>, n = frames) => { for (let i = 0; i < n; i++) r.step(); };

describe('Irimi horizontal jump amplification', () => {
  it.each([[1, 9], [2, 18], [3, 36], [4, 72]])('covers %s used jumps: %s blocks without disturbing the jump', (jumps, distance) => {
    const boost = rig(), control = rig();
    boost.jump(jumps); control.jump(jumps);
    const x = boost.p.body.x;
    expect(boost.p.startDash('forward', 1, dry)).toBe(true);
    expect(boost.p.invulnT).toBe(DASH_TIME);
    span(boost); span(control);
    expect(boost.p.body.x - x).toBeCloseTo(distance, 8);
    expect(boost.p.body.y).toBeCloseTo(control.p.body.y, 8);
    expect(boost.p.body.vy).toBeCloseTo(control.p.body.vy, 8);
    expect(boost.p.invulnT).toBe(0);
    boost.p.dashCool = 0;
    expect(boost.p.startDash('forward', 1, dry)).toBe(false);
  });

  it('does not auto-jump, boost a fall or count a cancelled jump', () => {
    const fall = rig(); fall.p.spawnAt(0.5, 9, 0.5); span(fall, 1);
    expect(fall.p.body.vy).toBeLessThan(0);
    expect(fall.p.startDash('forward', 1, dry)).toBe(true);
    span(fall);
    expect(fall.p.body.x).toBeCloseTo(5, 8);
    const cancelled = rig();
    cancelled.hooks.jump = () => null;
    cancelled.jump(1);
    expect(cancelled.p.body.y).toBe(0);
    expect(cancelled.p.startDash('forward', 1, dry)).toBe(true);
    span(cancelled);
    expect(cancelled.p.body.x).toBeCloseTo(5, 8);
  });

  it('stacks distance and cooldown within bounds, but preserves aimed vertical and fluid distance', () => {
    const capped = rig(999);
    expect(capped.stats.dash).toBe(4);
    capped.jump(4);
    expect(capped.p.startDash('forward', capped.stats.dash, dry)).toBe(true);
    expect(capped.p.dashCool).toBeCloseTo(0.5);
    span(capped);
    expect(capped.p.body.x - 0.5).toBeCloseTo(93.6, 8);
    for (const [pitch, wet] of [[1.45, false], [-1.4, false], [0, true]] as const) {
      expect(irimiDash('forward', 0, pitch, wet, 4, 4).displacement)
        .toEqual(irimiDash('forward', 0, pitch, wet, 1, 0).displacement);
    }
    const two = rig(2);
    two.step();
    expect(two.p.startDash('forward', 2, dry)).toBe(true);
    expect(two.p.dashCool).toBeCloseTo(0.7);
    span(two);
    expect(two.p.body.x - 0.5).toBeCloseTo(4.95, 8);
  });

  it('does not tunnel through a one-block hard wall at the maximum speed or mine behind it', () => {
    const hard = 17, soft = 18;
    const r = rig(4, (x, y) => y < 0 || x === hard || x === soft);
    const mined: number[] = [];
    r.hooks.dashBreak = x => { mined.push(x); return x === soft; };
    r.jump(4);
    expect(r.p.startDash('forward', 4, dry)).toBe(true);
    span(r);
    expect(r.p.body.x + r.p.body.hw).toBeLessThanOrEqual(hard + 1e-6);
    expect(mined).toContain(hard);
    expect(mined).not.toContain(soft);
  });
});

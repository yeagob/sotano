// Lucid Dream's flight (docs/design/built/practices/MIRACLES.md): while the phase lasts the body has no gravity and moves
// in a straight line where the player steers (up with jump, down with crouch). Without the phase the walk and its
// gravity are as before (the rig is the one of player-verbs.test.ts).

import { describe, expect, it } from 'vitest';
import { Player, type PlayerHooks, type PlayerUpdateOptions } from '../src/entities/player';
import { BASE_STATS, type Stats } from '../src/core/stats';
import type { Input } from '../src/input/input';

const DT = 1 / 60;
const none = () => false;
const flat = (_x: number, y: number) => y <= 0;

function rig(solid: (x: number, y: number, z: number) => boolean, start: [number, number, number], opts: PlayerUpdateOptions = {}) {
  const p = new Player();
  p.spawnAt(start[0], start[1], start[2]);
  const held = new Set<string>();
  const move = { x: 0, y: 0 };
  const input = {
    hit: () => false, held: (a: string) => held.has(a), move,
    lookDX: 0, lookDY: 0, sensitivity: 1,
  } as unknown as Input;
  const hooks: PlayerHooks = { jump: v => v, land: () => {}, bump: v => v };
  const stats: Stats = { ...BASE_STATS };
  const step = (dt: number) => p.update(dt, input, stats, solid, hooks, undefined, opts);
  const run = (seconds: number) => { for (let t = 0; t < seconds - 1e-9; t += DT) step(DT); };
  return { p, held, move, run, step };
}

describe('Lucid Dream flight: the body moves through the world without gravity while the phase lasts', () => {
  it('stays where it is with no input while phased, even with nothing under it', () => {
    const r = rig(none, [0.5, 10, 0.5], { phased: true });
    r.run(2);
    expect(r.p.body.y).toBeCloseTo(10, 9);
    expect(r.p.body.vy).toBeCloseTo(0, 9);
  });

  it('rises with jump and sinks with crouch, at the flight speed, and nothing pulls it down', () => {
    const up = rig(none, [0.5, 10, 0.5], { phased: true });
    up.held.add('jump');
    up.run(0.5);
    expect(up.p.body.y - 10).toBeCloseTo(4.5, 2);

    const down = rig(none, [0.5, 10, 0.5], { phased: true });
    down.held.add('crouch');
    down.run(0.5);
    expect(10 - down.p.body.y).toBeGreaterThan(4);
  });

  it('moves in a straight line along the way the player looks, up and down included', () => {
    const r = rig(none, [0.5, 10, 0.5], { phased: true });
    r.move.y = 1;          // forward
    r.p.pitch = Math.PI / 4; // looking up: forward is up and away
    r.run(0.25);
    const dy = r.p.body.y - 10, dz = r.p.body.z - 0.5, dx = r.p.body.x - 0.5;
    expect(Math.abs(dx)).toBeLessThan(1e-9);
    expect(dy).toBeGreaterThan(0.5);
    expect(dz).toBeLessThan(-0.5);
    // the same ratio all the way: a straight line
    expect(dy / -dz).toBeCloseTo(1, 2);

    const level = rig(none, [0.5, 10, 0.5], { phased: true });
    level.move.y = 1;
    level.run(0.5);
    expect(level.p.body.y).toBeCloseTo(10, 9);
    expect(level.p.body.z - 0.5).toBeCloseTo(-4.5, 2);
  });

  it('without the phase the same body walks and falls under gravity, as before', () => {
    const r = rig(flat, [0.5, 6, 0.5]);
    r.held.add('jump');
    r.run(0.1);
    r.held.clear();
    r.run(1.5);
    expect(r.p.body.y).toBeCloseTo(1, 1);
    expect(r.p.body.onGround).toBe(true);
  });

  it('when the phase ends in the air the body falls from where it is, at rest, under gravity', () => {
    const r = rig(none, [0.5, 10, 0.5], { phased: true });
    r.held.add('jump');
    r.run(0.3);
    const top = r.p.body.y;
    r.held.clear();
    const ended = rig(flat, [r.p.body.x, top, r.p.body.z]);
    ended.run(0.05);
    expect(ended.p.body.y).toBeLessThan(top);
    expect(ended.p.body.vy).toBeLessThan(0);
  });
});

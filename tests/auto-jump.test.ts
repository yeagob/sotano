import { describe, expect, it, vi } from 'vitest';
import { BASE_STATS } from '../src/core/stats';
import { Player, type PlayerHooks } from '../src/entities/player';
import type { Input } from '../src/input/input';

type Solid = (x: number, y: number, z: number) => boolean;
const floor: Solid = (_x, y) => y < 0;

function rig(extra: Solid, opts: { auto?: boolean; stats?: Partial<typeof BASE_STATS>; yaw?: number; autoStep?: PlayerHooks['autoStep']; fps?: number } = {}) {
  const p = new Player();
  p.spawnAt(0.5, 0, 0.5);
  p.body.onGround = true;
  p.yaw = opts.yaw ?? -Math.PI / 2;
  p.autoJump = opts.auto ?? true;
  const jump = vi.fn((v: number) => v);
  const hooks: PlayerHooks = { jump, land: () => {}, bump: () => 0, autoStep: opts.autoStep };
  const stats = { ...BASE_STATS, ...opts.stats };
  const solid: Solid = (x, y, z) => floor(x, y, z) || extra(x, y, z);
  const fps = opts.fps ?? 60;
  const walk = (seconds: number, y = 1) => {
    const input = { hit: () => false, held: () => false, move: { x: 0, y }, lookDX: 0, lookDY: 0, sensitivity: 0 } as unknown as Input;
    for (let i = 0; i < seconds * fps; i++) p.update(1 / fps, input, stats, solid, hooks);
  };
  return { p, jump, walk };
}

const step: Solid = (x, y) => x >= 3 && y === 0;
const wall: Solid = (x, y) => x >= 3 && y < 2;
const stairs: Solid = (x, y) => x >= 2 && y >= 0 && y < Math.min(4, x - 1);

describe('auto-jump', () => {
  it.each([30, 60, 120])('walks up a block and a staircase at %i frames a second', fps => {
    const one = rig(step, { fps });
    one.walk(2);
    expect(one.p.body.y).toBeCloseTo(1);
    expect(one.p.body.x).toBeGreaterThan(4);
    expect(one.jump).toHaveBeenCalledTimes(1);
    const many = rig(stairs, { fps });
    many.walk(4);
    expect(many.p.body.y).toBeCloseTo(4);
    expect(many.jump).toHaveBeenCalledTimes(4);
  });

  it('does nothing when it is off, standing still or on flat ground', () => {
    const off = rig(step, { auto: false });
    off.walk(2);
    expect(off.p.body.y).toBe(0);
    expect(off.jump).not.toHaveBeenCalled();
    const still = rig(step);
    still.p.body.x = 2.7;
    still.walk(1, 0);
    expect(still.jump).not.toHaveBeenCalled();
    const flat = rig(() => false);
    flat.walk(1);
    expect(flat.jump).not.toHaveBeenCalled();
  });

  it('does not jump at a wall two blocks high, under a low ceiling or along a wall', () => {
    const low: Solid = (x, y, z) => step(x, y, z) || y === 2;
    for (const solid of [wall, low]) {
      const r = rig(solid);
      r.walk(2);
      expect(r.jump).not.toHaveBeenCalled();
    }
    const along = rig(step, { yaw: -0.4 });
    along.p.body.x = 2.7;
    along.walk(0.5);
    expect(along.jump).not.toHaveBeenCalled();
  });

  it('respects the block the game excludes, a crouch and a jump too weak to climb', () => {
    const cases = [rig(step, { autoStep: () => false }), rig(step, { stats: { jump: 0.5 } })];
    for (const r of cases) { r.walk(2); expect(r.jump).not.toHaveBeenCalled(); }
    const crouched = rig(step, { stats: { crouch: 1 } });
    crouched.p.crouching = true;
    crouched.p.body.h = 0.8;
    const input = { hit: () => false, held: (a: string) => a === 'crouch', move: { x: 0, y: 1 }, lookDX: 0, lookDY: 0, sensitivity: 0 } as unknown as Input;
    for (let i = 0; i < 240; i++) crouched.p.update(1 / 60, input, { ...BASE_STATS, crouch: 1 }, (x, y, z) => floor(x, y, z) || step(x, y, z), { jump: crouched.jump, land: () => {}, bump: () => 0 });
    expect(crouched.jump).not.toHaveBeenCalled();
  });
});

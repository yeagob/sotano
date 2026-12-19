import { describe, expect, it } from 'vitest';
import { BASE_STATS, type Stats } from '../src/core/stats';
import { Player, type PlayerHooks } from '../src/entities/player';
import type { DashDir } from '../src/input/gestures';
import type { Input } from '../src/input/input';
import { ROPE_MIN, TIE_Y, type Rope } from '../src/physics/grapple';
import { GRAVITY, JUMP_V } from '../src/physics/jump';
import { boxHits } from '../src/physics/voxel-collide';

const DT = 1 / 120;
const solid = (x: number, y: number, z: number) => x === 0 && y === 10 && z === 0;
const ceiling = (length = 4): Rope => ({ cx: 0, cy: 10, cz: 0, mat: 1, ax: 0.5, ay: 9.98, az: 0.5, length });

function player(stats: Partial<Stats> = {}, rope = ceiling()) {
  const p = new Player();
  p.spawnAt(rope.ax, rope.ay - rope.length - TIE_Y, rope.az);
  p.body.onGround = false;
  p.grapple.rope = rope;
  const jumps: Array<[number, number, 'rope' | undefined]> = [];
  const hooks: PlayerHooks = {
    jump: (v, air, source) => { jumps.push([v, air, source]); return v; },
    land: () => {}, bump: () => 0,
  };
  const frame = (hits: string[] = [], dashDir: DashDir | null = 'forward', held: string[] = []) => {
    const input = {
      move: { x: 0, y: 0 }, lookDX: 0, lookDY: 0, sensitivity: 1, dashDir,
      hit: (a: string) => hits.includes(a), held: (a: string) => held.includes(a),
    } as unknown as Input;
    p.update(DT, input, { ...BASE_STATS, grapple: 1, ...stats }, solid, hooks);
  };
  return { p, frame, jumps };
}

describe('Tender la mano intentional release', () => {
  it.each(['swing', 'reel'] as const)('jumps once at normal strength in %s without air-jump practices', mode => {
    const { p, frame, jumps } = player({ airJumps: 0, wallJumps: 0 });
    if (mode === 'reel') p.grapple.press(0, () => null);
    expect(p.grapple.mode).toBe(mode);
    p.body.vx = 2;
    p.body.vz = -1;
    const { x, y, z } = p.body;
    frame(['jump']);
    expect(p.grapple.rope).toBeNull();
    expect(p.grapple.held).toBe(false);
    expect(p.ropeReleasedByMove).toBe(true);
    expect(jumps).toEqual([[JUMP_V, 0, 'rope']]);
    expect(p.airStep).toBe(0);
    expect(p.body.x).toBeCloseTo(x + 2 * DT);
    expect(p.body.z).toBeCloseTo(z - DT);
    expect(p.body.y).toBeCloseTo(y + (JUMP_V - GRAVITY * DT) * DT);
    expect(p.grapple.release(0.1)).toBe('none'); // releasing a previously held hook cannot relatch
    frame([], null, ['jump']);
    expect(p.ropeReleasedByMove).toBe(false);
    expect(jumps).toHaveLength(1);
  });

  it('neither spends nor restores the air-jump ladder, but allows a later fresh air jump', () => {
    const { p, frame, jumps } = player({ airJumps: 2 });
    p.airStep = 1;
    frame(['jump']);
    expect(p.airStep).toBe(1);
    expect(jumps).toHaveLength(1);
    frame(['jump']);
    expect(jumps).toHaveLength(2);
    expect(jumps[1].slice(1)).toEqual([2, undefined]);
    expect(p.airStep).toBe(2);
  });

  it('does not queue a jump from holding Space or while held by a game effect', () => {
    const { p, frame, jumps } = player();
    frame([], null, ['jump']);
    expect(p.grapple.rope).not.toBeNull();
    p.holdT = 1;
    frame(['jump']);
    expect(p.grapple.rope).not.toBeNull();
    expect(jumps).toHaveLength(0);
  });

  it('jumps at the shortest rope but normal voxel collision stops the head at the ceiling', () => {
    const { p, frame, jumps } = player({}, ceiling(ROPE_MIN));
    frame(['jump']);
    for (let i = 0; i < 50; i++) {
      const b = p.body;
      expect(boxHits(solid, b.x, b.y, b.z, b.hw, b.h)).toBe(false);
      frame();
    }
    expect(jumps).toHaveLength(1);
    expect(p.grapple.rope).toBeNull();
  });

  it('an accepted dash cuts the rope and retains normal dash precedence over jump', () => {
    const { p, frame, jumps } = player({ dash: 1 });
    p.grapple.press(0, () => null);
    const z = p.body.z;
    frame(['dash', 'jump']);
    expect(p.dashStarted).toBe(true);
    expect(p.body.z).toBeLessThan(z);
    expect(p.grapple.rope).toBeNull();
    expect(p.grapple.held).toBe(false);
    expect(p.ropeReleasedByMove).toBe(true);
    expect(jumps).toHaveLength(0);
  });

  it.each(['no practice', 'cooldown', 'air dash already spent', 'no direction'] as const)(
    'a refused dash (%s) keeps the rope and its button held', reason => {
      const { p, frame } = player({ dash: reason === 'no practice' ? 0 : 1 });
      const rope = p.grapple.rope!;
      p.grapple.press(0, () => null);
      if (reason === 'cooldown') p.dashCool = 1;
      if (reason === 'air dash already spent') p.dashAirUsed = true;
      frame(['dash'], reason === 'no direction' ? null : 'forward');
      expect(p.dashStarted).toBe(false);
      expect(p.grapple.rope).toBe(rope);
      expect(p.grapple.held).toBe(true);
      expect(p.ropeReleasedByMove).toBe(false);
    },
  );
});

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DIVE_CONFIRM_SECONDS, OuterEpicCue, portWaterColumn, SURFACE_CONFIRM_SECONDS, WORM_EARSHOT, wormSurfaced } from '../src/audio/outer-epic';
import { SandWorm } from '../src/entities/sand-worm';

describe('the outer encounter cue', () => {
  let gate: OuterEpicCue;
  beforeEach(() => { gate = new OuterEpicCue(); });
  it('holds for as long as the worm is out of the sand, ridden, tame or far along its swim, and not under it', () => {
    expect(wormSurfaced(false, false, true, 0)).toBe(false);
    for (const distance of [0, 18, 22.1, 60, 140]) {
      expect(wormSurfaced(true, false, true, distance)).toBe(true);
      expect(wormSurfaced(true, true, false, distance)).toBe(true);
    }
    expect(wormSurfaced(true, false, false, WORM_EARSHOT)).toBe(true);
    expect(wormSurfaced(true, false, false, WORM_EARSHOT + .1)).toBe(false);
  });
  it('covers a whole surfacing of the real worm in one stretch, ending when it has sunk', () => {
    const worm = new SandWorm({ ground: () => 20, random: () => .5, crack: () => {} }, 0, 0);
    const body = { x: 4, y: 20, z: 3, vx: 0, vy: 0, vz: 0, hw: .3, h: 1.8, onGround: true };
    const stretches: number[] = [];
    let on = false;
    for (let t = 0; t < 140 && worm.appearances < 2; t += 1 / 60) {
      worm.update(1 / 60, body, true);
      const next = gate.update(1 / 60, false, false, wormSurfaced(worm.visible, !!worm.rider, true, 200), false);
      if (next && !on) stretches.push(0);
      if (next) stretches[stretches.length - 1] += 1 / 60;
      on = next;
    }
    expect(stretches).toHaveLength(1);
    expect(stretches[0]).toBeGreaterThan(worm.windows[0] + 10);
  });
  it('includes the dock, reef and dive cave after the coast reflection, not an arbitrary offshore swim', () => {
    const port = { x: 200, z: 100 };
    expect(portWaterColumn(163, 106, port, -1)).toBe(true);
    expect(portWaterColumn(155, 115, port, -1)).toBe(true);
    expect(portWaterColumn(237, 106, port, 1)).toBe(true);
    expect(portWaterColumn(249, 106, port, -1)).toBe(false);
    expect(portWaterColumn(60, 106, port, -1)).toBe(false);
    expect(portWaterColumn(163, 132, port, -1)).toBe(false);
  });
  it('debounces head crossings of the surface and drops the hold immediately when leaving the port', () => {
    const step = (dt: number, head: boolean, port = true) => gate.update(dt, port, head, false, false);
    expect(step(DIVE_CONFIRM_SECONDS - .01, true)).toBe(false);
    expect(step(.04, false)).toBe(false);
    expect(step(DIVE_CONFIRM_SECONDS, true)).toBe(true);
    expect(step(SURFACE_CONFIRM_SECONDS - .01, false)).toBe(true);
    expect(step(.04, true)).toBe(true);
    expect(step(SURFACE_CONFIRM_SECONDS, false)).toBe(false);
    expect(step(DIVE_CONFIRM_SECONDS, true)).toBe(true);
    expect(step(.01, true, false)).toBe(false);
  });
  it('shares one continuous cue when the combat sources overlap and falls quiet after the last source', () => {
    const changes: boolean[] = [];
    let last = false;
    const play = vi.fn((on: boolean) => changes.push(on));
    for (const [worm, ice] of [[true, false], [true, true], [false, true], [false, false]]) {
      const next = gate.update(.1, false, false, worm, ice);
      if (next !== last) play(next);
      last = next;
    }
    expect(changes).toEqual([true, false]);
  });
});

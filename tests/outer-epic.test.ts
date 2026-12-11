import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DIVE_CONFIRM_SECONDS, OuterEpicCue, portWaterColumn, SURFACE_CONFIRM_SECONDS, wormBattle } from '../src/audio/outer-epic';

describe('the outer encounter cue', () => {
  let gate: OuterEpicCue;
  beforeEach(() => { gate = new OuterEpicCue(); });
  it('only treats a hostile worm attacking nearby or executing a cobra attack as a fight', () => {
    for (const phase of ['hidden', 'telegraph', 'dive', 'gone', 'dead'] as const)
      expect(wormBattle(phase, false, false, true, 0)).toBe(false);
    expect(wormBattle('rear', false, false, true, 18)).toBe(true);
    expect(wormBattle('cruise', false, false, true, 18)).toBe(true);
    expect(wormBattle('cruise', false, false, true, 22.1)).toBe(false);
    expect(wormBattle('aim', false, false, true, 40)).toBe(true);
    expect(wormBattle('cruise', true, false, true, 0)).toBe(false);
    expect(wormBattle('cruise', false, true, true, 0)).toBe(false);
    expect(wormBattle('crush', false, false, false, 0)).toBe(false);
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

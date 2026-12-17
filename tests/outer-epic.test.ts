import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DIVE_CONFIRM_SECONDS, OuterEpicCue, portWaterColumn, SURFACE_CONFIRM_SECONDS } from '../src/audio/outer-epic';

import { SandWorm } from '../src/entities/sand-worm';

describe('the outer encounter cue', () => {
  let gate: OuterEpicCue;
  beforeEach(() => { gate = new OuterEpicCue(); });
  it('keeps one cue through emergence, distant travel, taming and the whole dive', () => {
    const w = new SandWorm({ ground: () => 0, random: () => .5, crack: () => {} }, 0, 0);
    const changes: boolean[] = [];
    let playing = false;
    for (const state of ['hidden','telegraph','rear','aim','crush','recover','breach','cruise','dive','gone','dead'] as const) {
      w.state = state;
      const body = {x: 0, z: 0, y: 0, vx: 0, vy: 0, vz: 0, hw: .3, h: 1.8, onGround: true};
      for (const distance of [0, 23, 1000, 5]) {
        body.x = w.head.x + distance;
        if (state === 'cruise') {
          w.tamed = true;
          w.update(.01,body,distance < 30);
        }
        const next = gate.update(.1, false, false, w.visible, false);
        if (next !== playing) changes.push(next);
        playing = next;
        expect(playing, state + ' at ' + distance).toBe(!['hidden','telegraph','gone','dead'].includes(state));
      }
    }
    expect(changes).toEqual([true, false]);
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

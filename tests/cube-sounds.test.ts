// Cube pushes and falls (issue #617): a player pushing a loose cube by walking into it kicks it every cooldown, a
// positive intention pushes it with a bounce, and a falling cube lands with a bounce. However long the push lasts,
// every voice these events build must stop soon after it starts, and the kicks must keep their rhythm (not stack).
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeContext, FakeNode } from './helpers/offline-audio';
import { seedFx } from '../src/core/fx';
import * as audio from '../src/audio/sfx';

let ctx: FakeContext;

beforeAll(() => {
  vi.stubGlobal('AudioContext', class extends FakeContext { constructor() { super(); ctx = this; } });
  seedFx(617);
  audio.unlockAudio();
});

beforeEach(() => { ctx.currentTime = 1; });

interface Timed { constructor: { name: string }; t0: number; t1: number }
const isSource = (n: FakeNode) => n.constructor.name === 'Osc' || n.constructor.name === 'BufSrc';

/** The longest life (stop minus start, on the audio clock) of any source built since `mark`, and how many there are. */
function lives(mark: number): { longest: number; count: number; unstopped: number } {
  let longest = 0, count = 0, unstopped = 0;
  for (const n of ctx.nodes.slice(mark)) {
    if (!isSource(n)) continue;
    const s = n as unknown as Timed;
    count++;
    if (!Number.isFinite(s.t1) || !(s.t1 > s.t0)) { unstopped++; continue; }
    longest = Math.max(longest, s.t1 - s.t0);
  }
  return { longest, count, unstopped };
}

describe('cube pushes and falls', () => {
  it('walking into a cube kicks it every cooldown for as long as the push lasts; each kick stops on its own', () => {
    const mark = ctx.nodes.length;
    const start = ctx.currentTime;
    // 20 s of pushing: a kick every 0.45 s (the cube's cooldown, game.ts touchDebris)
    for (let t = 0; t < 20; t += 0.45) {
      ctx.currentTime = start + t;
      audio.sfx.kick();
    }
    const r = lives(mark);
    expect(r.unstopped).toBe(0);
    expect(r.longest).toBeLessThan(0.5);
    // not stacked: every kick is a fresh voice, one per cooldown
    expect(r.count).toBeGreaterThan(40);
  });

  it('a stream of bounces (a pushed cube every frame, or a fall of many cubes) stays bounded and every bounce stops', () => {
    const mark = ctx.nodes.length;
    const start = ctx.currentTime;
    // 5 s at 60 frames a second: a bounce each frame, as a cube pushed against a wall would report
    for (let f = 0; f < 300; f++) {
      ctx.currentTime = start + f / 60;
      audio.sfx.bounce(6);
    }
    const r = lives(mark);
    expect(r.unstopped).toBe(0);
    expect(r.longest).toBeLessThan(0.5);
    // two sources a voice (a noise and a tone); the retrigger rule drops the repeats inside its gap, so fewer voices than frames
    expect(r.count).toBeLessThan(2 * 300);
  });

  it('a fall that lands a dozen cubes at once leaves no voice running after its length', () => {
    const mark = ctx.nodes.length;
    ctx.currentTime += 1;
    for (let i = 0; i < 12; i++) audio.sfx.bounce(4 + i * 0.5);
    audio.sfx.land(9);
    const r = lives(mark);
    expect(r.unstopped).toBe(0);
    expect(r.longest).toBeLessThan(0.5);
  });
});

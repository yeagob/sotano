// The three cosmetic streams (src/core/fx.ts, issue #645): a draw on one never moves another, so a sound
// change cannot move a loose cube or a creature, and a seeded run replays each stream on its own.
import { afterEach, describe, expect, it } from 'vitest';
import { fx, seedFx, soundFx, wanderFx } from '../src/core/fx';

const take = (s: { random(): number }, n: number) => Array.from({ length: n }, () => s.random());

describe('cosmetic streams', () => {
  afterEach(() => seedFx(null));

  it('a seeded stream replays the same sequence', () => {
    seedFx(7); const a = [take(fx, 5), take(soundFx, 5), take(wanderFx, 5)];
    seedFx(7); const b = [take(fx, 5), take(soundFx, 5), take(wanderFx, 5)];
    expect(b).toEqual(a);
  });

  it('sound draws never move the presentation or the wander stream', () => {
    seedFx(7); const quiet = [take(fx, 8), take(wanderFx, 8)];
    seedFx(7); take(soundFx, 100); const loud = [take(fx, 8), take(wanderFx, 8)];
    expect(loud).toEqual(quiet);
  });

  it('wander and presentation draws never move each other or the sound', () => {
    seedFx(7); const s0 = take(soundFx, 8), w0 = take(wanderFx, 8);
    seedFx(7); take(fx, 50); const s1 = take(soundFx, 8); take(fx, 50); const w1 = take(wanderFx, 8);
    expect(s1).toEqual(s0);
    expect(w1).toEqual(w0);
  });

  it('the three streams give different sequences from one seed', () => {
    seedFx(7);
    const [a, b, c] = [take(fx, 4), take(soundFx, 4), take(wanderFx, 4)];
    expect(a).not.toEqual(b);
    expect(a).not.toEqual(c);
    expect(b).not.toEqual(c);
  });

  it('the presentation stream keeps the root seed, as before the split', () => {
    seedFx(1);
    const first = fx.random();
    let s = 1 + 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    expect(first).toBe(((t ^ (t >>> 14)) >>> 0) / 4294967296);
  });
});

// The photo's wait for its break effects (issue #1090), as pure game-time arithmetic: the wait ends when the effects alive
// at the press have ended, never later than the 1.0 s cap, and never before the press.

import { describe, expect, it } from 'vitest';
import { PHOTO_SETTLE_CAP, photoSettled, photoSettleAt } from '../src/game/photo-wait';

describe('the photo waits for the break effects of its press', () => {
  it('the cap is a fixed 1.0 s of game time', () => {
    expect(PHOTO_SETTLE_CAP).toBe(1.0);
  });

  it('with no effect alive at the press, the photo settles at the press', () => {
    expect(photoSettleAt(10, -Infinity)).toBe(10);
    expect(photoSettleAt(10, 9)).toBe(10);
  });

  it('an effect that ends before the cap sets the wait: the photo settles when the effect has ended', () => {
    expect(photoSettleAt(10, 10.6)).toBeCloseTo(10.6, 9);
    expect(photoSettleAt(10, 10.75)).toBeCloseTo(10.75, 9);
  });

  it('an effect that outlives the cap does not hold the photo past 1.0 s', () => {
    expect(photoSettleAt(10, 15)).toBe(11);
  });

  it('the photo is taken only once the settle time has come', () => {
    expect(photoSettled(10.99, 11)).toBe(false);
    expect(photoSettled(11, 11)).toBe(true);
    expect(photoSettled(12, 11)).toBe(true);
  });
});

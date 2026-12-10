import { describe, expect, it } from 'vitest';
import { WORM } from '../src/entities/sand-worm';
import { wormFeedback, wormRideNotice } from '../src/game/worm-feedback';

const player = { dead: false, x: 0, z: 0 };
const worm = { visible: true, dead: false, tamed: false, warmth: 5, mouthBlasts: 1, rider: null, head: { x: 0, z: 0 } };
describe('desert worm status feedback', () => {
  it('uses the real positive and swallowed-blast counts, not fictitious HP', () => {
    expect(wormFeedback(worm, player)).toEqual({ tamed: false, warmth: 5, blasts: 1, ratio: 5 / WORM.tamePower });
    expect(wormFeedback({ ...worm, warmth: 1999, mouthBlasts: -2 }, player)).toEqual({ tamed: false, warmth: WORM.tamePower, blasts: 0, ratio: 1 });
  });
  it('fills an already allied worm’s bar without rewriting its historical count', () => {
    const legacy = { ...worm, warmth: 12, tamed: true };
    expect(wormFeedback(legacy, player)).toMatchObject({ tamed: true, warmth: 12, ratio: 1 });
    expect(legacy.warmth).toBe(12);
    expect(wormFeedback({ ...legacy, tamed: false }, player)).toMatchObject({ warmth: 12, ratio: 12 / WORM.tamePower });
  });
  it('hides for a hidden, dead or distant worm and for a dead player, but not a rider', () => {
    expect(wormFeedback(null, player)).toBeNull();
    expect(wormFeedback({ ...worm, visible: false }, player)).toBeNull();
    expect(wormFeedback({ ...worm, dead: true }, player)).toBeNull();
    expect(wormFeedback(worm, { ...player, dead: true })).toBeNull();
    const distant = { ...worm, head: { x: 129, z: 0 } };
    expect(wormFeedback(distant, player)).toBeNull();
    expect(wormFeedback({ ...distant, rider: {} }, player)).not.toBeNull();
  });
  it('distinguishes climbing on the back from acquiring steering, without repeated notices', () => {
    expect(wormRideNotice(false, false, 'mounted')).toBe('worm.riding');
    expect(wormRideNotice(false, true, 'mounted')).toBe('worm.piloting');
    expect(wormRideNotice(false, true, 'none')).toBe('worm.piloting');
    expect(wormRideNotice(true, true, 'none')).toBeNull();
    expect(wormRideNotice(true, false, 'dismounted')).toBeNull();
  });
});

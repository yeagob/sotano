import { describe, expect, it } from 'vitest';
import { PALETTE } from '../src/content/palette';
import { Rng } from '../src/core/rng';
import { SandWorm, WORM, type WormBody } from '../src/entities/sand-worm';
import { CALM_FROM, CALM_TO, calmColour, wormFeedback, wormRideNotice, type WormBarFacts } from '../src/game/worm-feedback';

const player = { dead: false };
/** A wild worm whose head was just hit by its rider, standing on the head. */
const worm: WormBarFacts = { visible: true, dead: false, tamed: false, warmth: 5, rider: { seg: 0 }, clock: 10, calmAt: 10 };

describe('the worm\'s calm bar (#648)', () => {
  it('shows the real positive force over the fixed total, not fictitious HP', () => {
    expect(wormFeedback(worm, player)).toEqual({ tamed: false, warmth: 5, ratio: 5 / WORM.tamePower, fill: calmColour(5 / WORM.tamePower) });
    expect(wormFeedback({ ...worm, warmth: WORM.tamePower * 3 }, player)).toMatchObject({ warmth: WORM.tamePower, ratio: 1 });
  });

  it('shows only for a moment after a counted hit from above, then fades, even with the rider still on the head', () => {
    // seen but never hit: no bar, even with the rider on the head
    expect(wormFeedback({ ...worm, warmth: 0, calmAt: -Infinity }, player)).toBeNull();
    // progress kept but no recent hit: the rider standing on the head does not bring it back
    expect(wormFeedback({ ...worm, clock: 99 }, player)).toBeNull();
    // it lingers BAR_LINGER_S after the last counted hit, on the head or off it, then goes
    for (const rider of [{ seg: 0 }, { seg: 4 }, null]) {
      expect(wormFeedback({ ...worm, rider, clock: 10 + WORM.barLingerS }, player)).not.toBeNull();
      expect(wormFeedback({ ...worm, rider, clock: 10 + WORM.barLingerS + 0.1 }, player)).toBeNull();
    }
  });

  it('only a counted positive hit on the head from its rider starts the bar\'s timer', () => {
    const rng = new Rng(7);
    const w = new SandWorm({ ground: () => 20, random: () => rng.next(), crack: () => {} }, 0, 0);
    const body: WormBody = { x: 10, y: 20, z: -6, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8, onGround: true };
    for (let i = 0; i < 60 * 120 && w.state !== 'cruise'; i++) w.update(1 / 60, body, true);
    for (let i = 0; i < 60 * 15; i++) w.update(1 / 60, null, true);
    const h = w.segments[0], s3 = w.segments[3];
    // no rider, a negative intention, the body: none of them start it
    w.intention(h.x, h.top - 1, h.z, true, 5);
    Object.assign(body, { x: h.x, z: h.z, y: h.top, vy: 0, onGround: false });
    expect(w.support(body, false)).toBe('mounted');
    w.intention(h.x, h.top - 1, h.z, false, 5);
    w.intention(s3.x, s3.top - 1, s3.z, true, 5);
    expect(w.calmAt).toBe(-Infinity);
    expect(wormFeedback(w, player)).toBeNull();
    // a breath from the side does not start it either; a counted one does
    w.breath([{ x: h.x - h.hz * 20, y: h.top - 3, z: h.z + h.hx * 20 }, { x: h.x, y: h.top - 3, z: h.z }], true, 5);
    expect(w.calmAt).toBe(-Infinity);
    expect(w.intention(h.x, h.top - 1, h.z, true, 5)).toBe('calm');
    expect(w.calmAt).toBe(w.clock);
    expect(wormFeedback(w, player)).not.toBeNull();
  });

  it('a tame worm shows a full bar, "it obeys you", only while the rider steers from its head', () => {
    expect(wormFeedback({ ...worm, tamed: true, warmth: WORM.tamePower }, player)).toMatchObject({ tamed: true, ratio: 1, fill: calmColour(1) });
    expect(wormFeedback({ ...worm, tamed: true, rider: { seg: 3 } }, player)).toBeNull();
    // an older tame save keeps its historical count; the bar is still full
    const legacy = { ...worm, warmth: 12, tamed: true };
    expect(wormFeedback(legacy, player)).toMatchObject({ tamed: true, warmth: 12, ratio: 1 });
    expect(legacy.warmth).toBe(12);
  });

  it('hides for a hidden or dead worm and for a dead player', () => {
    expect(wormFeedback(null, player)).toBeNull();
    expect(wormFeedback({ ...worm, visible: false }, player)).toBeNull();
    expect(wormFeedback({ ...worm, dead: true }, player)).toBeNull();
    expect(wormFeedback(worm, { dead: true })).toBeNull();
  });

  it('its colour goes from cold.body when empty to light.gold when full, both palette tokens', () => {
    expect(CALM_FROM).toBe('cold.body');
    expect(CALM_TO).toBe('light.gold');
    expect(calmColour(0)).toBe(PALETTE[CALM_FROM].toUpperCase());
    expect(calmColour(1)).toBe(PALETTE[CALM_TO].toUpperCase());
    expect(calmColour(-1)).toBe(calmColour(0));
    expect(calmColour(2)).toBe(calmColour(1));
    // a visible progression: the half-way colour is neither end
    const mid = calmColour(0.5);
    expect(mid).not.toBe(calmColour(0));
    expect(mid).not.toBe(calmColour(1));
    expect(mid).toMatch(/^#[0-9A-F]{6}$/);
  });

  it('distinguishes climbing on the back from acquiring steering, without repeated notices', () => {
    expect(wormRideNotice(false, false, 'mounted')).toBe('worm.riding');
    expect(wormRideNotice(false, true, 'mounted')).toBe('worm.piloting');
    expect(wormRideNotice(false, true, 'none')).toBe('worm.piloting');
    expect(wormRideNotice(true, true, 'none')).toBeNull();
    expect(wormRideNotice(true, false, 'dismounted')).toBeNull();
  });

  it('at the tame moment the tame card speaks alone: no piloting toast stacked on it (#648)', () => {
    expect(wormRideNotice(false, true, 'none', true)).toBeNull();
    expect(wormRideNotice(false, true, 'mounted', true)).toBeNull();
    // later seatings still say it
    expect(wormRideNotice(false, true, 'mounted', false)).toBe('worm.piloting');
  });
});

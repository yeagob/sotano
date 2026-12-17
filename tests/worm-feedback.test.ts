import { describe, expect, it } from 'vitest';
import { PALETTE } from '../src/content/palette';
import { HEAD } from '../src/render/worm-model';
import { Rng } from '../src/core/rng';
import { SandWorm, WORM, type WormBody } from '../src/entities/sand-worm';
import { BLAST_RED, blastRedden, CALM_FROM, CALM_TO, calmColour, wormCalmShade, wormRideNotice, wormSlot, type WormCalmFacts, type WormSlotFacts } from '../src/game/worm-feedback';

const player = { dead: false };
/** A wild worm whose head was just hit from above by a positive intention. */
const calm: WormCalmFacts = { tamed: false, warmth: 5, clock: 10, calmAt: 10 };
/** A wild worm out of the sand, its rider on the head. */
const seen: WormSlotFacts = { visible: true, dead: false, tamed: false, rider: { seg: 0 }, mouthBlasts: 0 };

describe('the worm\'s calm is its own colour, no bar (#648)', () => {
  it('blends its joints from cold to gold by the real force over the fixed total', () => {
    expect(wormCalmShade(calm)).toBe(calmColour(5 / WORM.tamePower));
    expect(wormCalmShade({ ...calm, warmth: WORM.tamePower / 2 })).toBe(calmColour(0.5));
    expect(wormCalmShade({ ...calm, warmth: WORM.tamePower * 3 })).toBe(calmColour(1));
  });

  it('shows only for a moment after a counted hit from above, then the joints go back to their own colour', () => {
    // never hit: its own colour
    expect(wormCalmShade({ ...calm, warmth: 0, calmAt: -Infinity })).toBeNull();
    // progress kept but no recent hit
    expect(wormCalmShade({ ...calm, clock: 99 })).toBeNull();
    expect(wormCalmShade({ ...calm, clock: 10 + WORM.calmShowS })).not.toBeNull();
    expect(wormCalmShade({ ...calm, clock: 10 + WORM.calmShowS + 0.1 })).toBeNull();
    expect(wormCalmShade(null)).toBeNull();
  });

  it('a tame worm\'s joints are gold for good, whatever its historical count; its head\'s top only at the tame moment', () => {
    const tame = { ...calm, tamed: true, warmth: 12 };
    expect(wormCalmShade({ ...tame, calmAt: -Infinity, clock: 999 })).toBe(calmColour(1));
    // the head's top (not lasting): gold at the tame hit, its copper again after the moment
    expect(wormCalmShade(tame, false)).toBe(calmColour(1));
    expect(wormCalmShade({ ...tame, clock: 10 + WORM.calmShowS + 0.1 }, false)).toBeNull();
    // a wild worm: the same colour on both parts
    expect(wormCalmShade(calm, false)).toBe(wormCalmShade(calm));
  });

  it('only a counted positive hit on the head from above starts its colour', () => {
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
    expect(wormCalmShade(w)).toBeNull();
    // a breath from the side does not start it either; a counted one does
    w.breath([{ x: h.x - h.hz * 20, y: h.top - 3, z: h.z + h.hx * 20 }, { x: h.x, y: h.top - 3, z: h.z }], true, 5);
    expect(w.calmAt).toBe(-Infinity);
    expect(w.intention(h.x, h.top - 1, h.z, true, 5)).toBe('calm');
    expect(w.calmAt).toBe(w.clock);
    expect(wormCalmShade(w)).toBe(calmColour(5 / WORM.tamePower));
  });
});

describe('each swallowed blast reddens the head (#648, owner)', () => {
  const red = (h: string) => parseInt(h.slice(1, 3), 16);
  it('adds 100 to the red channel per blast, clamped, keeping green and blue: two blasts give +200', () => {
    expect(BLAST_RED).toBe(100);
    const base = '#202020';
    expect(blastRedden(base, 0)).toBe('#202020');
    expect(red(blastRedden(base, 1))).toBe(0x20 + 100);
    expect(red(blastRedden(base, 2))).toBe(0x20 + 200);
    expect(blastRedden(base, 2).slice(3)).toBe('2020');
    expect(red(blastRedden(base, 3))).toBe(255);
  });

  it('the head\'s dark copper keeps zero, one and two blasts apart on every face (owner, #648)', () => {
    for (const f of ['top', 'flank', 'belly'] as const) {
      const base = PALETTE[HEAD[f]], r0 = red(base);
      expect(r0, f).toBeLessThanOrEqual(255 - 2 * BLAST_RED);
      expect(red(blastRedden(base, 1)), f).toBe(r0 + 100);
      expect(red(blastRedden(base, 2)), f).toBe(r0 + 200);
    }
    expect([0, 1, 2].map(n => blastRedden(PALETTE[HEAD.top], n))).toEqual(['#37251A', '#9B251A', '#FF251A']);
    expect([0, 1, 2].map(n => blastRedden(PALETTE[HEAD.flank], n))).toEqual(['#2C1D14', '#901D14', '#F41D14']);
    expect([0, 1, 2].map(n => blastRedden(PALETTE[HEAD.belly], n))).toEqual(['#21160F', '#85160F', '#E9160F']);
  });

  it('is separate from the calm: blasts never change the calm colour, and taming still works after two', () => {
    const rng = new Rng(7);
    const w = new SandWorm({ ground: () => 20, random: () => rng.next(), crack: () => {} }, 0, 0);
    const body: WormBody = { x: 10, y: 20, z: -6, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8, onGround: true };
    for (let i = 0; i < 60 * 120 && w.state !== 'cruise'; i++) w.update(1 / 60, body, true);
    for (let i = 0; i < 60 * 15; i++) w.update(1 / 60, null, true);
    const h = w.segments[0];
    Object.assign(body, { x: h.x, z: h.z, y: h.top, vy: 0, onGround: false });
    w.support(body, false);
    expect(w.intention(h.x, h.top - 1, h.z, true, 300)).toBe('calm');
    const shade = wormCalmShade(w);
    const mouth = [h.x + h.hx * (WORM.plate / 2 - 0.5), h.top - WORM.radius, h.z + h.hz * (WORM.plate / 2 - 0.5)] as const;
    expect(w.explosive(...mouth)).toBe('swallowed');
    expect(w.explosive(...mouth)).toBe('swallowed');
    expect(w.mouthBlasts).toBe(2);
    expect(w.warmth).toBe(300);
    expect(wormCalmShade(w)).toBe(shade);
    expect(w.intention(h.x, h.top - 1, h.z, true, WORM.tamePower - 300)).toBe('tame');
  });
});

describe('the worm in the boss slot: text only (#648)', () => {
  it('a tame worm says "it obeys you" while the rider steers from any plate', () => {
    expect(wormSlot({ ...seen, tamed: true }, player)).toEqual({ kind: 'obeys' });
    expect(wormSlot({ ...seen, tamed: true, rider: { seg: 3 } }, player)).toEqual({ kind: 'obeys' });
    expect(wormSlot({ ...seen, tamed: true, rider: null }, player)).toBeNull();
  });

  it('the swallowed blasts are their own count, shown once there is one, never the calm', () => {
    expect(wormSlot(seen, player)).toBeNull();
    expect(wormSlot({ ...seen, mouthBlasts: 1 }, player)).toEqual({ kind: 'blasts', n: 1, total: WORM.mouthBlasts });
    expect(wormSlot({ ...seen, mouthBlasts: 2, rider: null }, player)).toEqual({ kind: 'blasts', n: 2, total: 3 });
  });

  it('hides for a hidden or dead worm and for a dead player', () => {
    const w = { ...seen, mouthBlasts: 1 };
    expect(wormSlot(null, player)).toBeNull();
    expect(wormSlot({ ...w, visible: false }, player)).toBeNull();
    expect(wormSlot({ ...w, dead: true }, player)).toBeNull();
    expect(wormSlot(w, { dead: true })).toBeNull();
  });

  it('the calm colour goes from cold.body at nothing to light.gold when tame, both palette tokens', () => {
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

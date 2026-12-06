import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { pal, PALETTE } from '../src/content/palette';
import { LightCandidates, LIGHT_SLOTS, createLightSlots, selectLights } from '../src/render/dynamic-lights';
import {
  FRIENDLY_BREATH_RAD, FRIENDLY_GLOW, FRIENDLY_LIGHT_ENERGY, FRIENDLY_LIGHT_RADIUS, FRIENDLY_LIGHT_TOKEN, addFriendlyLights, friendlyBreath, givesFriendlyLight,
  type FriendlyLightBody,
} from '../src/render/friendly-light';

const body = (over: Partial<FriendlyLightBody>): FriendlyLightBody => ({
  id: 1, faction: 'projection', alive: true, hidden: false, spawning: 0, tags: new Set(), body: { x: 4, y: 1, z: 5, h: 1 }, ...over,
});

describe('friendly light: who gives it', () => {
  it('gives light to an ally (faction self): an escort, the mended, the inverted', () => {
    expect(givesFriendlyLight(body({ faction: 'self' }))).toBe(true);
    expect(givesFriendlyLight(body({ faction: 'self', tags: new Set(['mended']) }))).toBe(true);
  });

  it('gives light to a presence and to a peaceful creature (both neutral, by their tag)', () => {
    expect(givesFriendlyLight(body({ faction: 'neutral', tags: new Set(['presence']) }))).toBe(true);
    expect(givesFriendlyLight(body({ faction: 'neutral', tags: new Set(['creature']) }))).toBe(true);
    expect(givesFriendlyLight(body({ faction: 'neutral', tags: new Set(['creature', 'habitat']) }))).toBe(true);
  });

  it('never gives light to a projection, hostile or allied-in-waiting, whatever its tags', () => {
    expect(givesFriendlyLight(body({ faction: 'projection' }))).toBe(false);
    expect(givesFriendlyLight(body({ faction: 'projection', tags: new Set(['presence']) }))).toBe(false);
    expect(givesFriendlyLight(body({ faction: 'projection', tags: new Set(['creature']) }))).toBe(false);
  });

  it('gives no light to a neutral body without its tag (the Sanctuary Boundary is a wall, not a friend)', () => {
    expect(givesFriendlyLight(body({ faction: 'neutral', tags: new Set(['boundary']) }))).toBe(false);
    expect(givesFriendlyLight(body({ faction: 'neutral' }))).toBe(false);
  });

  it('gives no light to a body that is dead, hidden or still materialising', () => {
    expect(givesFriendlyLight(body({ faction: 'self', alive: false }))).toBe(false);
    expect(givesFriendlyLight(body({ faction: 'self', hidden: true }))).toBe(false);
    expect(givesFriendlyLight(body({ faction: 'self', spawning: 0.4 }))).toBe(false);
  });
});

describe('friendly light: its numbers', () => {
  it('is slight: energy well under a practice (0.55), radius under a practice (3 blocks)', () => {
    expect(FRIENDLY_LIGHT_ENERGY).toBeGreaterThan(0);
    expect(FRIENDLY_LIGHT_ENERGY).toBeLessThanOrEqual(0.35);
    expect(FRIENDLY_LIGHT_RADIUS).toBe(2.8);
    expect(FRIENDLY_GLOW).toBeGreaterThan(0);
    expect(FRIENDLY_GLOW).toBeLessThanOrEqual(0.15); // the body's own glow: slight
    expect(FRIENDLY_LIGHT_RADIUS).toBeLessThan(3);
  });

  it('breathes slower than 1 Hz, between 0.85 and 1 of its energy, never a flicker', () => {
    expect(FRIENDLY_BREATH_RAD / (2 * Math.PI)).toBeLessThan(1);
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < 2000; i++) {
      const k = friendlyBreath(i / 60, 3);
      lo = Math.min(lo, k); hi = Math.max(hi, k);
    }
    expect(lo).toBeGreaterThanOrEqual(0.85 - 1e-9);
    expect(hi).toBeLessThanOrEqual(1 + 1e-9);
    expect(hi - lo).toBeGreaterThan(0.1);
  });

  it('is warm: its colour is light.core, never a cold token (cold is the projections\')', () => {
    expect(FRIENDLY_LIGHT_TOKEN.startsWith('light.')).toBe(true);
    const cold = Object.entries(PALETTE).filter(([t]) => t.startsWith('cold.')).map(([, hex]) => hex.toUpperCase());
    expect(cold).not.toContain(PALETTE[FRIENDLY_LIGHT_TOKEN].toUpperCase());
  });
});

describe('friendly light: the candidates of a frame', () => {
  it('adds the friends only, at the middle of their body, in their colour, and counts them', () => {
    const c = new LightCandidates();
    const bodies = [
      body({ id: 1, faction: 'self', body: { x: 1, y: 2, z: 3, h: 1 } }),
      body({ id: 2, faction: 'projection', body: { x: 9, y: 2, z: 9, h: 1 } }),
      body({ id: 3, faction: 'neutral', tags: new Set(['presence']), body: { x: 5, y: 0, z: 5, h: 2 } }),
      body({ id: 4, faction: 'neutral', tags: new Set(['boundary']), body: { x: 7, y: 0, z: 7, h: 2 } }),
    ];
    expect(addFriendlyLights(c, bodies, 0)).toBe(2);
    expect(c.count).toBe(2);
    expect(c.x[0]).toBe(1); expect(c.y[0]).toBeCloseTo(2.5, 5); expect(c.z[0]).toBe(3);
    expect(c.radius[0]).toBeCloseTo(FRIENDLY_LIGHT_RADIUS, 5); // a Float32 slot
    expect(c.energy[0]).toBeGreaterThan(0);
    expect(c.energy[0]).toBeLessThanOrEqual(FRIENDLY_LIGHT_ENERGY);
    const warm = pal(FRIENDLY_LIGHT_TOKEN);
    expect(c.r[0]).toBeCloseTo(new THREE.Color(warm).r, 5);
  });

  it('never gives more than its energy, at any breath', () => {
    const c = new LightCandidates();
    for (let i = 0; i < 40; i++) addFriendlyLights(c, [body({ id: i, faction: 'self' })], i * 0.37);
    for (let i = 0; i < c.count; i++) {
      expect(c.energy[i]).toBeLessThanOrEqual(FRIENDLY_LIGHT_ENERGY + 1e-9);
      expect(c.energy[i]).toBeGreaterThan(0);
    }
  });

  it('loses to a practice near the eye: a practice of 0.55 at the same spot takes the first slot', () => {
    const c = new LightCandidates();
    addFriendlyLights(c, [body({ id: 1, faction: 'self', body: { x: 0, y: 0, z: 0, h: 0 } })], 0);
    c.add(0.5, 0, 0, 3, 0xffffff, 0.55);
    const slots = createLightSlots();
    expect(selectLights(c, 0, 0, 0, slots)).toBe(Math.min(2, LIGHT_SLOTS));
    expect(slots.col[3]).toBeCloseTo(0.55, 5);
    expect(slots.col[7]).toBeCloseTo(FRIENDLY_LIGHT_ENERGY * (1 - 0.15 * (0.5 + 0.5 * Math.sin(0 + 1 * 1.3))), 5);
  });
});

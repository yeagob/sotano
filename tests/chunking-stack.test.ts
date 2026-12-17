import { describe, it, expect } from 'vitest';
import { ITEMS } from '../src/content/items';
import { SYNERGIES } from '../src/content/synergies';
import { intentFromStats } from '../src/combat/intents';
import { BASE_STATS, StatSheet } from '../src/core/stats';
import { Rng } from '../src/core/rng';
import { createBus, type IntentSpec } from '../src/game/events';
import { Inventory } from '../src/items/inventory';
import type { HostApi } from '../src/items/types';

function setup(count: number, beam = false) {
  const bus = createBus();
  const stats = new StatSheet();
  const launched: IntentSpec[] = [];
  const host = { bus, stats: () => stats.all, rng: () => new Rng(1), message: () => {},
    launch: (spec: IntentSpec) => launched.push(spec),
  } as unknown as HostApi;
  const inv = new Inventory(new Map(ITEMS.map(i => [i.id, i])), SYNERGIES, stats, () => bus, () => host);
  for (let i = 0; i < count; i++) inv.gain('chunking');
  if (beam) inv.gain('kiai');
  function hit(spec: IntentSpec, kind: 'actor' | 'block' | 'cube' = 'actor') {
    bus.emit('intentHit', { kind, target: 1, x: 0, y: 1, z: 0, nx: 0, ny: 0, nz: 1,
      vx: 0, vy: 0, vz: -1, intent: spec });
    bus.flush();
  }
  return { bus, stats, inv, launched, hit };
}

describe('Connect the Dots generation stacking', () => {
  for (const polarity of ['positive', 'negative'] as const) {
    it.each([1, 2, 3])('makes one split per impact with %i copies', count => {
      const r = setup(count);
      let level: IntentSpec[] = [intentFromStats(BASE_STATS, polarity)];
      const originalCarry = r.stats.get('carry');
      for (let depth = 1; depth <= count; depth++) {
        r.launched.length = 0;
        for (const spec of level) r.hit(spec);
        expect(r.launched).toHaveLength(2 ** depth);
        for (const child of r.launched) {
          expect(child.polarity).toBe(polarity);
          expect(child.damage).toBeCloseTo(BASE_STATS.damage / 2 ** depth);
          expect(child.mining).toBeCloseTo(BASE_STATS.mining / 2 ** depth);
          expect(child.speed).toBeCloseTo(16 * 0.6 ** depth);
        }
        level = [...r.launched];
      }
      r.launched.length = 0;
      level.forEach(child => r.hit(child));
      expect(r.launched).toHaveLength(0);
      expect(originalCarry).toBeGreaterThan(BASE_STATS.carry);
    });
  }

  it('keeps the recipe book unique when it is offered again', () => {
    const r = setup(0);
    expect(r.inv.gain('bookofsecrets')).not.toBeNull();
    expect(r.inv.gain('bookofsecrets')).toBeNull();
  });

  it('does not split when an intention hits a loose cube', () => {
    const r = setup(3);
    r.hit(intentFromStats(BASE_STATS, 'negative'), 'cube');
    expect(r.launched).toHaveLength(0);
  });

  it('keeps the normal beam impact path compatible with two copies', () => {
    const r = setup(2, true);
    expect(r.inv.weapon).toBe('beam');
    // Beam emits intentHit once per projection with its frozen shot spec.
    const beamShot = intentFromStats(BASE_STATS, 'positive');
    r.hit(beamShot);
    expect(r.launched).toHaveLength(2);
    const children = [...r.launched];
    r.launched.length = 0;
    children.forEach(child => r.hit(child));
    expect(r.launched).toHaveLength(4);
  });
});

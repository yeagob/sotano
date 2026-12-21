import { Vector3 } from 'three';
import { beamRays } from '../src/combat/weapons';
import { describe, expect, it } from 'vitest';
import { intentFromStats } from '../src/combat/intents';
import { BASE_STATS } from '../src/core/stats';
import { Patience, patienceBurst } from '../src/game/patience';

describe('Patience', () => {
  it('only charges while owned and consumes once after two seconds', () => {
    const p = new Patience();
    p.tick(5, false);
    expect(p.fraction).toBe(0);
    p.tick(1, true);
    expect(p.fraction).toBe(.5);
    expect(p.consume(true)).toBe(false);
    p.tick(2, true);
    expect(p.consume(true)).toBe(true);
    expect(p.fraction).toBe(0);
    expect(p.consume(true)).toBe(false);
    p.tick(2, true);
    p.tick(0, false);
    expect(p.fraction).toBe(0);
  });

  it('conserves three seconds of damage and size through the seven-projectile cap', () => {
    for (const polarity of ['positive', 'negative'] as const) {
      const shot = intentFromStats(BASE_STATS, polarity);
      const b = patienceBurst(shot, 6);
      expect(b.total).toBe(7);
      expect(b.spec.damage * b.total).toBeCloseTo(18 * shot.damage);
      expect(b.spec.radius * b.total).toBeCloseTo(18 * shot.radius);
      expect(b.spec.polarity).toBe(polarity);
    }
  });

  it('fans a charged beam into exactly seven rays without multiplying damage', () => {
    const shape = { volley: 3, twoHands: true, formation: { triad: true, spiral: true }, homing: 0, homingTarget: 'block' as const };
    const eye = new Vector3(0, 0, 0), aim = new Vector3(0, 0, 1);
    const fan = beamRays({ ...shape, patience: true }, eye, aim, aim, 0);
    expect(fan).toHaveLength(7);
    expect(fan.reduce((sum, ray) => sum + ray.share, 0)).toBeCloseTo(1);
    expect(new Set(fan.map(ray => ray.dir.x)).size).toBe(7);
    expect(beamRays(shape, eye, aim, aim, 0)).toHaveLength(9);
  });

  it('folds formations into the same cap but retains their damage contribution', () => {
    const shot = { ...intentFromStats(BASE_STATS, 'negative'), volley: 2, formation: { triad: true, spiral: false } };
    expect(patienceBurst(shot, 1).total).toBe(7);
    expect(patienceBurst(shot, 1).spec.formation).toBeUndefined();
  });
});

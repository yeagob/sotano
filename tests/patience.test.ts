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

  it('folds formations into the same cap but retains their damage contribution', () => {
    const shot = { ...intentFromStats(BASE_STATS, 'negative'), volley: 2, formation: { triad: true, spiral: false } };
    expect(patienceBurst(shot, 1).total).toBe(7);
    expect(patienceBurst(shot, 1).spec.formation).toBeUndefined();
  });
});

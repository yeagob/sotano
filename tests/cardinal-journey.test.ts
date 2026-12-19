import { describe, expect, it } from 'vitest';
import { CardinalJourney, HORIZON_CUE_RADIUS } from '../src/audio/cardinal-journey';

describe('tree horizon journey', () => {
  for (const [label, angle] of [['east', 0], ['north', -Math.PI / 2], ['diagonal', Math.PI / 4]] as const) {
    it(`starts on the radial crossing, including ${label} and changing headings`, () => {
      const j = new CardinalJourney();
      const events: string[] = [];
      for (let r = 0; r <= HORIZON_CUE_RADIUS + 4; r++) {
        const a = angle + r * 0.007;
        const e = j.sample(Math.cos(a) * r, Math.sin(a) * r, 0, 0, true, r * 100);
        if (e) { expect(r).toBeGreaterThanOrEqual(HORIZON_CUE_RADIUS); expect(r).toBeLessThanOrEqual(HORIZON_CUE_RADIUS + 1); events.push(e); j.acceptStart(); }
      }
      expect(events).toEqual(['start']);
    });
  }

  it('does not stop on return, detours or a second crossing; stops when leaving the surface context', () => {
    const j = new CardinalJourney();
    let t = 0;
    for (let r = 5; r <= HORIZON_CUE_RADIUS + 2; r++) {
      if (j.sample(r, 0, 0, 0, true, t += 50) === 'start') j.acceptStart();
    }
    for (let r = HORIZON_CUE_RADIUS + 2; r >= 60; r--) expect(j.sample(r, 0, 0, 0, true, t += 50)).toBeNull();
    for (let r = 60; r <= HORIZON_CUE_RADIUS + 2; r++) expect(j.sample(r, 0, 0, 0, true, t += 50)).toBeNull();
    for (let r = HORIZON_CUE_RADIUS + 2; r >= 3; r--) expect(j.sample(r, 0, 0, 0, true, t += 50)).toBeNull();
    expect(j.sample(3, 0, 0, 0, false, t += 50)).toBe('stop');
  });

  it('never begins from a distant Continue or a teleport across the circle', () => {
    const j = new CardinalJourney();
    expect(j.sample(96, 0, 0, 0, true, 0)).toBeNull();
    expect(j.sample(97, 0, 0, 0, true, 100)).toBeNull();
    j.reset();
    expect(j.sample(0, 0, 0, 0, true, 200)).toBeNull();
    expect(j.sample(96, 0, 0, 0, true, 300)).toBeNull();
    expect(j.sample(97, 0, 0, 0, true, 400)).toBeNull();
  });

  it('retries a temporarily refused cue on the same departure', () => {
    const j = new CardinalJourney();
    for (let r = 0; r < HORIZON_CUE_RADIUS; r++) expect(j.sample(r, 0, 0, 0, true, r * 50)).toBeNull();
    expect(j.sample(HORIZON_CUE_RADIUS, 0, 0, 0, true, 5000)).toBe('start');
    expect(j.sample(HORIZON_CUE_RADIUS + 1, 0, 0, 0, true, 5050)).toBe('start');
    j.acceptStart();
    expect(j.sample(HORIZON_CUE_RADIUS + 2, 0, 0, 0, true, 5100)).toBeNull();
  });
});

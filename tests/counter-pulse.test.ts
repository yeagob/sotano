import { describe, expect, it } from 'vitest';
import {
  CounterRise, PULSE_CLASS, PULSE_SPARK_CAP, PULSE_SPARKS, restartPulse, sparkCount, sparkPaths, type PulseTarget,
} from '../src/game/counter-pulse';

// #1083: the bomb and key counters pulse only when their count rises.
describe('counter pickup pulse', () => {
  for (const counter of ['bombs', 'keys']) {
    describe(counter, () => {
      it('takes the first value as the baseline, not a rise', () => {
        const r = new CounterRise();
        expect(r.rose(3, 0)).toBe(false);
        expect(r.rose(3, 0)).toBe(false);
      });

      it('fires once on a rise, not on the frames after it', () => {
        const r = new CounterRise();
        r.rose(1, 0);
        expect(r.rose(2, 0)).toBe(true);
        expect(r.rose(2, 0)).toBe(false);
      });

      it('does not fire on a fall (a bomb used, a key spent)', () => {
        const r = new CounterRise();
        r.rose(4, 0);
        expect(r.rose(3, 0)).toBe(false);
        expect(r.rose(0, 0)).toBe(false);
      });

      it('takes the first value after a load or a new run as the new baseline', () => {
        const r = new CounterRise();
        r.rose(0, 0);
        expect(r.rose(7, 1)).toBe(false); // a save load set 7 wholesale
        expect(r.rose(8, 1)).toBe(true);
        expect(r.rose(99, 2)).toBe(false); // a sandbox fill
      });

      it('fires again on a second rise in a row', () => {
        const r = new CounterRise();
        r.rose(0, 0);
        expect(r.rose(1, 0)).toBe(true);
        expect(r.rose(2, 0)).toBe(true);
      });
    });
  }

  it('restarts the class cleanly: removed, reflowed, added', () => {
    const log: string[] = [];
    const el: PulseTarget = {
      classList: { add: c => log.push(`+${c}`), remove: c => log.push(`-${c}`) },
      get offsetWidth() { log.push('reflow'); return 0; },
    };
    restartPulse(el);
    restartPulse(el);
    expect(log).toEqual([`-${PULSE_CLASS}`, 'reflow', `+${PULSE_CLASS}`, `-${PULSE_CLASS}`, 'reflow', `+${PULSE_CLASS}`]);
  });

  it('caps the sparks at 8 and drops them under reduced motion', () => {
    expect(PULSE_SPARK_CAP).toBe(8);
    expect(sparkCount(PULSE_SPARKS, false)).toBe(PULSE_SPARKS);
    expect(PULSE_SPARKS).toBeLessThanOrEqual(PULSE_SPARK_CAP);
    expect(sparkCount(50, false)).toBe(8);
    expect(sparkCount(PULSE_SPARKS, true)).toBe(0);
    expect(sparkCount(-2, false)).toBe(0);
    expect(sparkPaths(50, () => 0.5)).toHaveLength(8);
  });

  it('sends the sparks 10 to 18 px out', () => {
    for (const rnd of [() => 0, () => 0.999]) {
      for (const { dx, dy } of sparkPaths(PULSE_SPARKS, rnd)) {
        const r = Math.hypot(dx, dy);
        expect(r).toBeGreaterThanOrEqual(9);
        expect(r).toBeLessThanOrEqual(19);
      }
    }
  });
});

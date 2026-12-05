import { describe, expect, it } from 'vitest';
import { RestartHold } from '../src/input/restart-hold';

describe('keyboard restart hold (#525)', () => {
  it('requires two full seconds and fires only once', () => {
    const hold = new RestartHold();
    hold.press(10);
    expect(hold.progress(1010, true)).toBe(0.5);
    expect(hold.progress(2009, true)).toBeLessThan(1);
    expect(hold.progress(2010, true)).toBe(1);
    expect(hold.progress(3000, true)).toBe(0);
  });

  it('cancels a tap and does not add time across separate presses', () => {
    const hold = new RestartHold();
    hold.press(100);
    hold.cancel();
    expect(hold.progress(125, true)).toBe(0);
    hold.press(200);
    expect(hold.progress(1600, true)).toBe(0.7);
    hold.cancel();
    hold.press(1620);
    expect(hold.progress(2250, true)).toBeLessThan(1);
    expect(hold.progress(3620, true)).toBe(1);
  });

  it('requires a new press after leaving a valid gameplay context', () => {
    const hold = new RestartHold();
    hold.press(100);
    expect(hold.progress(1500, true)).toBeGreaterThan(0);
    expect(hold.progress(1600, false)).toBe(0);
    expect(hold.progress(5000, true)).toBe(0);
  });
});

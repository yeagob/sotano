// The brightness curve (issue #906): the multiplier and its clamp, the ambient it gives a floor, and the emission of the light
// sources, which falls as the room gets brighter and switches off at the threshold. Pure functions, no scene.

import { describe, expect, it } from 'vitest';
import {
  AMBIENT_MAX, AMBIENT_MIN, BRIGHTNESS_DESKTOP, BRIGHTNESS_MAX, BRIGHTNESS_MIN, BRIGHTNESS_STEP, BRIGHTNESS_TOUCH, SOURCE_OFF,
  ambientAt, brightnessMultiplier, clampBrightness, lightSourceScale,
} from '../src/render/brightness';
import { FLOOR_MOODS } from '../src/render/room-light';

describe('brightness multiplier', () => {
  it('is 1 + value / 100, so −50 is half the light and +50 is one and a half', () => {
    expect(brightnessMultiplier(0)).toBe(1);
    expect(brightnessMultiplier(15)).toBeCloseTo(1.15, 12);
    expect(brightnessMultiplier(-50)).toBeCloseTo(0.5, 12);
    expect(brightnessMultiplier(50)).toBeCloseTo(1.5, 12);
  });

  it('clamps the value to the range, so the multiplier stays between one half and one and a half', () => {
    expect(clampBrightness(80)).toBe(BRIGHTNESS_MAX);
    expect(clampBrightness(-200)).toBe(BRIGHTNESS_MIN);
    expect(brightnessMultiplier(999)).toBeCloseTo(1.5, 12);
    expect(brightnessMultiplier(-999)).toBeCloseTo(0.5, 12);
  });

  it('reads anything that is not a finite number as the desktop default', () => {
    for (const v of [NaN, Infinity, '20', null, undefined]) expect(clampBrightness(v as number)).toBe(BRIGHTNESS_DESKTOP);
  });

  it('gives the phone default 15 and the steps of five the bar uses', () => {
    expect(BRIGHTNESS_TOUCH).toBe(15);
    expect(BRIGHTNESS_STEP).toBe(5);
    expect(BRIGHTNESS_MIN).toBe(-50);
    expect(BRIGHTNESS_MAX).toBe(50);
  });
});

describe('ambient light of a floor', () => {
  it('is the floor’s own ambient at the default, and multiplied by m otherwise', () => {
    for (const mood of FLOOR_MOODS) {
      expect(ambientAt(mood.ambient, 1)).toBeCloseTo(mood.ambient, 12);
      expect(ambientAt(mood.ambient, brightnessMultiplier(15))).toBeCloseTo(mood.ambient * 1.15, 12);
    }
  });

  it('never goes to zero, and never past full light, at any brightness of any floor', () => {
    for (const mood of [...FLOOR_MOODS, { ambient: 0 }, { ambient: 1 }, { ambient: 0.56 }]) {
      for (let v = BRIGHTNESS_MIN; v <= BRIGHTNESS_MAX; v += BRIGHTNESS_STEP) {
        const a = ambientAt(mood.ambient, brightnessMultiplier(v));
        expect(a).toBeGreaterThanOrEqual(AMBIENT_MIN);
        expect(a).toBeLessThanOrEqual(AMBIENT_MAX);
      }
    }
  });

  it('keeps the darkest floor clearly lit at the bottom of the range: half its own ambient, never black', () => {
    const darkest = Math.min(...FLOOR_MOODS.map(m => m.ambient));
    expect(ambientAt(darkest, brightnessMultiplier(BRIGHTNESS_MIN))).toBeCloseTo(darkest / 2, 12);
    expect(ambientAt(darkest, brightnessMultiplier(BRIGHTNESS_MIN))).toBeGreaterThan(0);
  });
});

describe('light sources: the emission falls as the room gets brighter and switches off', () => {
  it('is full at the default and at any darker setting', () => {
    expect(lightSourceScale(brightnessMultiplier(BRIGHTNESS_DESKTOP))).toBe(1);
    for (let v = BRIGHTNESS_MIN; v <= 0; v += BRIGHTNESS_STEP) expect(lightSourceScale(brightnessMultiplier(v))).toBe(1);
  });

  it('falls with every step brighter, and is still on at the mobile default', () => {
    let last = 1;
    for (let v = 0; v <= BRIGHTNESS_MAX; v += BRIGHTNESS_STEP) {
      const s = lightSourceScale(brightnessMultiplier(v));
      expect(s).toBeLessThanOrEqual(last + 1e-12);
      last = s;
    }
    const atPhone = lightSourceScale(brightnessMultiplier(BRIGHTNESS_TOUCH));
    expect(atPhone).toBeGreaterThan(0.8);
    expect(atPhone).toBeLessThan(1);
  });

  it('switches off exactly at the threshold, and stays off above it', () => {
    expect(SOURCE_OFF).toBe(1.4);
    expect(lightSourceScale(SOURCE_OFF)).toBe(0);
    expect(lightSourceScale(brightnessMultiplier(40))).toBe(0);
    expect(lightSourceScale(brightnessMultiplier(BRIGHTNESS_MAX))).toBe(0);
    expect(lightSourceScale(SOURCE_OFF - 1e-9)).toBeLessThan(1e-6);
  });

  it('never gives a negative or a non-finite emission', () => {
    for (let v = BRIGHTNESS_MIN; v <= BRIGHTNESS_MAX; v++) {
      const s = lightSourceScale(brightnessMultiplier(v));
      expect(Number.isFinite(s)).toBe(true);
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThanOrEqual(1);
    }
    expect(lightSourceScale(NaN)).toBe(1);
  });
});

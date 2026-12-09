import { describe, expect, it } from 'vitest';
import { BIOME } from '../src/world/biomes';
import { sampleClimate, exteriorWeight, type ClimateWeights } from '../src/render/outer-climate';
import { mountainGust } from '../src/render/outer-wind';
import { landmarkExposure } from '../src/render/outdoor-exposure';

// Model actual generation 53 without baking these coordinates into the climate application.
const layout = { desert: { x: 0, z: 1 }, ice: { x: 0, z: -1 }, mountains: { x: 1, z: 0 }, sea: { x: -1, z: 0 } };
const weights = (partial: Partial<ClimateWeights> = {}): ClimateWeights => ({
  [BIOME.void]: 1, [BIOME.sea]: 0, [BIOME.desert]: 0, [BIOME.mountains]: 0, [BIOME.ice]: 0, ...partial,
});
const outside = { surfaceWorld: true, cavern: false, submerged: false, elevation: 3, generation: 53 };

describe('continuous outdoor climate (#677)', () => {
  it('neutral Tree has an invisible zenith sun at any height; it is not the Sky finale', () => {
    for (const height of [0, 100, 146, 260, 1000]) {
      const f = sampleClimate(weights(), layout, exteriorWeight(outside), height);
      expect([f.share, f.sunVisibility, f.sunX, f.sunY, f.sunZ, f.aurora, f.wind]).toEqual([0, 0, 0, 1, 0, 0, 0]);
    }
    expect(exteriorWeight({ ...outside, surfaceWorld: false })).toBe(0);
  });

  it('legacy worlds and cavern/submersion never receive exterior weather', () => {
    for (const generation of [50, 51, 52]) expect(exteriorWeight({ ...outside, generation })).toBe(0);
    expect(exteriorWeight({ ...outside, cavern: true })).toBe(0);
    expect(exteriorWeight({ ...outside, submerged: true })).toBe(0);
    expect(exteriorWeight({ ...outside, elevation: -1 })).toBe(0);
    expect(exteriorWeight({ ...outside, elevation: 3 })).toBe(1);
  });

  it('the lower coastal sun and veiled mountain sun follow semantic geography, not a hardcoded sign', () => {
    const coast = weights({ [BIOME.void]: 0, [BIOME.sea]: 1 });
    const peaks = weights({ [BIOME.void]: 0, [BIOME.mountains]: 1 });
    const c = sampleClimate(coast, layout, 1, 2), m = sampleClimate(peaks, layout, 1, 101);
    expect(c.sunX).toBeLessThan(-0.9);
    expect(c.sunY).toBeLessThan(0.16);
    expect(m.sunX).toBeGreaterThan(0.8);
    expect(m.sunY).toBeGreaterThan(c.sunY);
    expect(m.sunVisibility).toBeLessThan(c.sunVisibility);
    expect(m.wind).toBe(1);
    expect(sampleClimate(peaks, layout, 1, 35).wind).toBe(0);
    expect(sampleClimate(coast, { ...layout, sea: { x: 1, z: 0 } }, 1, 2).sunX).toBeGreaterThan(0.9);
  });

  it('the midday desert disk grows gradually; ice adds aurora and never reveals its own sun', () => {
    let visibility = 0, radius = 0;
    for (let i = 0; i <= 100; i++) {
      const p = i / 100, d = sampleClimate(weights({ [BIOME.void]: 1 - p, [BIOME.desert]: p }), layout, 1, 3);
      expect(d.sunY).toBeGreaterThan(0.95);
      expect(d.sunVisibility).toBeGreaterThanOrEqual(visibility);
      expect(d.sunRadius).toBeGreaterThanOrEqual(radius);
      visibility = d.sunVisibility; radius = d.sunRadius;
    }
    expect(radius).toBeGreaterThan(0.05);
    const ice = sampleClimate(weights({ [BIOME.void]: 0, [BIOME.ice]: 1 }), layout, 1, 4);
    expect([ice.aurora, ice.sunVisibility, ice.wind]).toEqual([1, 0, 0]);
  });

  it('opposite bearings still interpolate one normalized sun; no sector switch discontinuity', () => {
    let old: ReturnType<typeof sampleClimate> | null = null;
    for (let i = 0; i <= 1000; i++) {
      const p = i / 1000;
      const f = sampleClimate(weights({ [BIOME.void]: 0, [BIOME.sea]: 1 - p, [BIOME.mountains]: p }), layout, 1, 100);
      expect(Math.hypot(f.sunX, f.sunY, f.sunZ)).toBeCloseTo(1, 10);
      expect(f.sunY).toBeGreaterThan(0);
      if (old) expect(Math.hypot(old.sunX - f.sunX, old.sunY - f.sunY, old.sunZ - f.sunZ)).toBeLessThan(0.009);
      old = f;
    }
  });

  it('exposes an open courtyard, not a roof, and blends continuously across its threshold', () => {
    const roof = (x: number, y: number) => y === 8 && x < 5;
    expect(landmarkExposure(2.5, 3, 4.5, 10, roof)).toBe(0);
    expect(landmarkExposure(6.5, 3, 4.5, 10, roof)).toBe(1);
    expect(landmarkExposure(5, 3, 4.5, 10, roof)).toBeCloseTo(0.5);
    expect(landmarkExposure(2.5, 10, 4.5, 10, roof)).toBe(1);
  });

  it('mountain wind direction is seed-stable and eases through the three-second gust boundary', () => {
    const p = mountainGust(259, 73);
    expect(p).toBe(mountainGust(259, 73));
    expect(p).not.toBe(mountainGust(260, 73));
    const a = mountainGust(259, 72 - 1e-4), b = mountainGust(259, 72 + 1e-4);
    expect(Math.hypot(Math.cos(a) - Math.cos(b), Math.sin(a) - Math.sin(b))).toBeLessThan(1e-5);
  });
});

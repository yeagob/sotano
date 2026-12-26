import { expect, it } from 'vitest';
import thresholdGuardian from '../src/content/bosses/threshold-guardian';
import { buildModel, paintAllied } from '../src/entities/enemies';
import { audit } from './fixtures/light-solids';
import { calls, film } from './fixtures/moving-solids';
import entry from '../tools/creature-viewer/entries/bosses/threshold-guardian';

it.each(['black', 'yellow', 'red'] as const)('seats every %s the Guardian part without shared planes', tier => {
  const { close, loose, floor } = audit(thresholdGuardian, tier);
  expect(close).toEqual([]);
  expect(loose).toEqual([]);
  expect(floor).toBeCloseTo(0);
});

it('keeps the definition, the signal and the halos of the Guardian', () => {
  expect(thresholdGuardian).toMatchObject({ surface: '01L', size: [0.9, 3], speed: 2, contactDamage: 8 });
  expect([thresholdGuardian.minFloor, thresholdGuardian.maxFloor]).toEqual([5, 5]);
  for (const model of [entry.before, thresholdGuardian.model]) {
    const v = buildModel({ ...thresholdGuardian, model }, 'black', true, true);
    expect(v.parts.get('tell')!.length).toBeGreaterThanOrEqual(2);
    expect(v.halos).toHaveLength(2);
    const colours = () => v.paints.map(p => p.mat.color.getHex());
    const hostile = colours();
    entry.pose(v, 0.75, true);
    expect(v.group.scale.x).toBeGreaterThan(1.1);
    paintAllied(v, true, true);
    paintAllied(v, false, false);
    expect(colours()).toEqual(hostile);
  }
});

it.each(['black', 'yellow', 'red'] as const)('drops its gate and thrusts its palm on the strike in %s', tier => {
  const { extremes, floor, loose, peak } = film(thresholdGuardian, [{ seconds: 1 }, { seconds: 0.75, move: 1, state: 'windup', pulse: 0, to: 1 }, { seconds: 0.8, move: 1, state: 'act', pulse: 0 }], tier);
  expect(extremes.hand!.z[0]).toBeLessThan(1.5);
  expect(extremes.hand!.z[1]).toBeCloseTo(6.5);
  expect(extremes.gate!.y[0]).toBeCloseTo(18);
  expect(loose).toEqual([]);
  expect(floor).toBeGreaterThan(-1e-3);
  expect(peak).toBeLessThanOrEqual(10);
  expect(calls(thresholdGuardian)).toBeLessThanOrEqual(6);
});

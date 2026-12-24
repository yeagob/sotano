import { expect, it } from 'vitest';
import thresholdGuardian from '../src/content/bosses/threshold-guardian';
import { buildModel, paintAllied } from '../src/entities/enemies';
import { audit } from './fixtures/light-solids';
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
    entry.pose(v, 1.3, true);
    expect(v.group.scale.x).toBeGreaterThan(1.1);
    paintAllied(v, true, true);
    paintAllied(v, false, false);
    expect(colours()).toEqual(hostile);
  }
});

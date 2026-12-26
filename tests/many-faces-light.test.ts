import { expect, it } from 'vitest';
import manyFaces from '../src/content/bosses/many-faces';
import { buildModel, paintAllied } from '../src/entities/enemies';
import { audit } from './fixtures/light-solids';
import { calls, film } from './fixtures/moving-solids';
import entry from '../tools/creature-viewer/entries/bosses/many-faces';

it.each(['black', 'yellow', 'red'] as const)('seats every %s the Many Faces part without shared planes', tier => {
  const { close, loose, floor } = audit(manyFaces, tier);
  expect(close).toEqual([]);
  expect(loose).toEqual([]);
  expect(floor).toBeCloseTo(0);
});

it('keeps the definition, the signal and the halos of the Many Faces', () => {
  expect(manyFaces).toMatchObject({ surface: '01L', size: [1.6, 2.4], speed: 1, contactDamage: 8 });
  expect([manyFaces.minFloor, manyFaces.maxFloor]).toEqual([7, 8]);
  for (const model of [entry.before, manyFaces.model]) {
    const v = buildModel({ ...manyFaces, model }, 'black', true, true);
    expect(v.parts.get('tell')!.length).toBeGreaterThanOrEqual(2);
    expect(v.halos).toHaveLength(2);
    const colours = () => v.paints.map(p => p.mat.color.getHex());
    const hostile = colours();
    entry.pose(v, 0.7, true);
    expect(v.group.scale.x).toBeGreaterThan(1.1);
    paintAllied(v, true, true);
    paintAllied(v, false, false);
    expect(colours()).toEqual(hostile);
  }
});

it.each(['black', 'yellow', 'red'] as const)('coils its masks, whirls them through the warning and flings them on the blow in %s', tier => {
  const { extremes, floor, loose, peak } = film(manyFaces, [{ seconds: 1, stage: 2 }, { seconds: 2.2, stage: 2, pulse: 0, to: 0.5 }, { seconds: 1.2, stage: 2, pulse: 0, to: 0.25 }], tier);
  expect(extremes.dance!.spin[0]).toBeLessThan(-1);
  expect(extremes.dance!.spin[1]).toBeGreaterThan(6);
  expect(loose).toEqual([]);
  expect(floor).toBeGreaterThan(-1e-3);
  expect(peak).toBeLessThanOrEqual(10);
  expect(calls(manyFaces)).toBeLessThanOrEqual(calls({ ...manyFaces, joints: undefined, motion: undefined, model: manyFaces.model.map(p => ({ ...p, joint: undefined })) }) + 1);
});

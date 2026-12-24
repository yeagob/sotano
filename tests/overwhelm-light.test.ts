import { expect, it } from 'vitest';
import overwhelm from '../src/content/bosses/overwhelm';
import { buildModel, paintAllied } from '../src/entities/enemies';
import { audit } from './fixtures/light-solids';
import entry from '../tools/creature-viewer/entries/bosses/overwhelm';

it.each(['black', 'yellow', 'red'] as const)('seats every %s Overwhelm part without shared planes', tier => {
  const { close, loose, floor } = audit(overwhelm, tier);
  expect(close).toEqual([]);
  expect(loose).toEqual([]);
  expect(floor).toBeCloseTo(0);
});

it('keeps the definition, the signal and the halos of Overwhelm', () => {
  expect(overwhelm).toMatchObject({ surface: '01L', size: [0.9, 2.8], speed: 2.6, contactDamage: 8 });
  expect([overwhelm.minFloor, overwhelm.maxFloor]).toEqual([3, 4]);
  for (const model of [entry.before, overwhelm.model]) {
    const v = buildModel({ ...overwhelm, model }, 'black', true, true);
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

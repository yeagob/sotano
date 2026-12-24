import { expect, it } from 'vitest';
import furnace from '../src/content/bosses/furnace';
import { buildModel, paintAllied } from '../src/entities/enemies';
import { audit } from './fixtures/light-solids';
import entry from '../tools/creature-viewer/entries/bosses/furnace';

it.each(['black', 'yellow', 'red'] as const)('seats every %s the Furnace part without shared planes', tier => {
  const { close, loose, floor } = audit(furnace, tier);
  expect(close).toEqual([]);
  expect(loose).toEqual([]);
  expect(floor).toBeCloseTo(0);
});

it('keeps the definition, the signal and the halos of the Furnace', () => {
  expect(furnace).toMatchObject({ surface: '01L', size: [1.4, 2.6], speed: 0.8, contactDamage: 8 });
  expect([furnace.minFloor, furnace.maxFloor]).toEqual([7, 8]);
  for (const model of [entry.before, furnace.model]) {
    const v = buildModel({ ...furnace, model }, 'black', true, true);
    expect(v.parts.get('core')!.length).toBeGreaterThanOrEqual(2);
    expect(v.halos).toHaveLength(3);
    const colours = () => v.paints.map(p => p.mat.color.getHex());
    const hostile = colours();
    entry.pose(v, 1.3, true);
    expect(v.group.scale.x).toBeGreaterThan(1.1);
    paintAllied(v, true, true);
    paintAllied(v, false, false);
    expect(colours()).toEqual(hostile);
  }
});

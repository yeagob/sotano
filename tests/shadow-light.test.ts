import { expect, it } from 'vitest';
import shadow from '../src/content/bosses/shadow';
import { buildModel, paintAllied } from '../src/entities/enemies';
import { audit } from './fixtures/light-solids';
import entry from '../tools/creature-viewer/entries/bosses/shadow';

it.each(['black', 'yellow', 'red'] as const)('seats every %s the Shadow part without shared planes', tier => {
  const { close, loose, floor } = audit(shadow, tier);
  expect(close).toEqual([]);
  expect(loose).toEqual([]);
  expect(floor).toBeCloseTo(0);
});

it('keeps the definition, the signal and the halos of the Shadow', () => {
  expect(shadow).toMatchObject({ surface: '01L', size: [0.34, 1.8], speed: 2.4, contactDamage: 8 });
  expect([shadow.minFloor, shadow.maxFloor]).toEqual([9, 9]);
  for (const model of [entry.before, shadow.model]) {
    const v = buildModel({ ...shadow, model }, 'black', true, true);
    expect(v.parts.get('tell')!.length).toBe(1);
    expect(v.halos).toHaveLength(1);
    const colours = () => v.paints.map(p => p.mat.color.getHex());
    const hostile = colours();
    entry.pose(v, 1.3, true);
    expect(v.group.scale.x).toBeGreaterThan(1.1);
    paintAllied(v, true, true);
    paintAllied(v, false, false);
    expect(colours()).toEqual(hostile);
  }
});

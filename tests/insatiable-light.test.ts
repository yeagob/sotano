import { expect, it } from 'vitest';
import insatiable from '../src/content/bosses/insatiable';
import { buildModel, paintAllied } from '../src/entities/enemies';
import { audit } from './fixtures/light-solids';
import entry from '../tools/creature-viewer/entries/bosses/insatiable';

it.each(['black', 'yellow', 'red'] as const)('seats every %s Insatiable part without shared planes', tier => {
  const { close, loose, floor } = audit(insatiable, tier);
  expect(close).toEqual([]);
  expect(loose).toEqual([]);
  expect(floor).toBeCloseTo(0);
});

it('keeps the definition, the signal and the halos of Insatiable', () => {
  expect(insatiable).toMatchObject({ surface: '01L', size: [1.4, 2.4], speed: 1, contactDamage: 8 });
  expect([insatiable.minFloor, insatiable.maxFloor]).toEqual([1, 2]);
  for (const model of [entry.before, insatiable.model]) {
    const v = buildModel({ ...insatiable, model }, 'black', true, true);
    expect(v.parts.get('core')!.length).toBeGreaterThanOrEqual(2);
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

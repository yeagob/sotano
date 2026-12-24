import { expect, it } from 'vitest';
import grudge from '../src/content/bosses/grudge';
import { buildModel, paintAllied } from '../src/entities/enemies';
import { audit } from './fixtures/light-solids';
import entry from '../tools/creature-viewer/entries/bosses/grudge';

it.each(['black', 'yellow', 'red'] as const)('seats every %s the Grudge part without shared planes', tier => {
  const { close, loose, floor } = audit(grudge, tier);
  expect(close).toEqual([]);
  expect(loose).toEqual([]);
  expect(floor).toBeCloseTo(0);
});

it('keeps the definition, the signal and the halos of the Grudge', () => {
  expect(grudge).toMatchObject({ surface: '01L', size: [1.3, 1.2], speed: 1, contactDamage: 8 });
  expect([grudge.minFloor, grudge.maxFloor]).toEqual([6, 6]);
  for (const model of [entry.before, grudge.model]) {
    const v = buildModel({ ...grudge, model }, 'black', true, true);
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

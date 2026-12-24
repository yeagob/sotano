import { expect, it } from 'vitest';
import downpour from '../src/content/bosses/downpour';
import { buildModel, paintAllied } from '../src/entities/enemies';
import { audit } from './fixtures/light-solids';
import entry from '../tools/creature-viewer/entries/bosses/downpour';

it.each(['black', 'yellow', 'red'] as const)('seats every %s Downpour part without shared planes', tier => {
  const { close, loose, floor } = audit(downpour, tier);
  expect(close).toEqual([]);
  expect(loose).toEqual([]);
  expect(floor).toBeGreaterThan(0);
});

it('keeps the definition, the signal and the halos of Downpour', () => {
  expect(downpour).toMatchObject({ surface: '01L', size: [1.4, 1.2], speed: 2.2, contactDamage: 8 });
  expect([downpour.minFloor, downpour.maxFloor]).toEqual([3, 4]);
  for (const model of [entry.before, downpour.model]) {
    const v = buildModel({ ...downpour, model }, 'black', true, true);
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

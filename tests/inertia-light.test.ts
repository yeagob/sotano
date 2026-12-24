import { expect, it } from 'vitest';
import inertia from '../src/content/bosses/inertia';
import { buildModel, paintAllied } from '../src/entities/enemies';
import { audit } from './fixtures/light-solids';
import entry from '../tools/creature-viewer/entries/bosses/inertia';

it.each(['black', 'yellow', 'red'] as const)('seats every %s Inertia part without shared planes', tier => {
  const { close, loose, floor } = audit(inertia, tier);
  expect(close).toEqual([]);
  expect(loose).toEqual([]);
  expect(floor).toBeCloseTo(0);
});

it('keeps the definition, the signal and the halos of Inertia', () => {
  expect(inertia).toMatchObject({ surface: '01L', size: [1.1, 2.6], speed: 2.4, contactDamage: 8 });
  expect([inertia.minFloor, inertia.maxFloor]).toEqual([1, 2]);
  for (const model of [entry.before, inertia.model]) {
    const v = buildModel({ ...inertia, model }, 'black', true, true);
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

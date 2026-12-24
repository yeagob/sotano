import { expect, it } from 'vitest';
import impostor from '../src/content/bosses/impostor';
import { buildModel, paintAllied } from '../src/entities/enemies';
import { audit } from './fixtures/light-solids';
import entry from '../tools/creature-viewer/entries/bosses/impostor';

it.each(['black', 'yellow', 'red'] as const)('seats every %s the Impostor part without shared planes', tier => {
  const { close, loose, floor } = audit(impostor, tier);
  expect(close).toEqual([]);
  expect(loose).toEqual([]);
  expect(floor).toBeCloseTo(0);
});

it('keeps the definition, the signal and the halos of the Impostor', () => {
  expect(impostor).toMatchObject({ surface: '01L', size: [1, 2.6], speed: 1.6, contactDamage: 8 });
  expect([impostor.minFloor, impostor.maxFloor]).toEqual([7, 8]);
  for (const model of [entry.before, impostor.model]) {
    const v = buildModel({ ...impostor, model }, 'black', true, true);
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

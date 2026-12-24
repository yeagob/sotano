import { expect, it } from 'vitest';
import oldRule from '../src/content/bosses/old-rule';
import { buildModel, paintAllied } from '../src/entities/enemies';
import { audit } from './fixtures/light-solids';
import entry from '../tools/creature-viewer/entries/bosses/old-rule';

it.each(['black', 'yellow', 'red'] as const)('seats every %s the Old Rule part without shared planes', tier => {
  const { close, loose, floor } = audit(oldRule, tier);
  expect(close).toEqual([]);
  expect(loose).toEqual([]);
  expect(floor).toBeCloseTo(0);
});

it('keeps the definition, the signal and the halos of the Old Rule', () => {
  expect(oldRule).toMatchObject({ surface: '01L', size: [1.4, 3.2], speed: 0.6, contactDamage: 8 });
  expect([oldRule.minFloor, oldRule.maxFloor]).toEqual([6, 6]);
  for (const model of [entry.before, oldRule.model]) {
    const v = buildModel({ ...oldRule, model }, 'black', true, true);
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

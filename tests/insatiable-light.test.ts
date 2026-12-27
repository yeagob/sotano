import { expect, it } from 'vitest';
import insatiable from '../src/content/bosses/insatiable';
import { buildModel, paintAllied } from '../src/entities/enemies';
import { audit } from './fixtures/light-solids';
import { calls, film } from './fixtures/moving-solids';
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
    entry.pose(v, 0.8, true);
    expect(v.group.scale.x).toBeGreaterThan(1.1);
    paintAllied(v, true, true);
    paintAllied(v, false, false);
    expect(colours()).toEqual(hostile);
  }
});

it.each(['black', 'yellow', 'red'] as const)('opens its jaw on the breath and snaps it on the bite in %s', tier => {
  const { extremes, floor, loose, peak } = film(insatiable, [{ seconds: 1 }, { seconds: 0.8, move: 1, state: 'windup', pulse: 0, to: 1 }, { seconds: 2.5, move: 1, state: 'act', pulse: 0.6 }, { seconds: 0.6, move: 1, state: 'recover', pulse: 0 }], tier);
  expect(extremes.jaw!.y[1]).toBeGreaterThan(15.5);
  expect(extremes.jaw!.y[0]).toBeCloseTo(11.5);
  expect(extremes.meal!.y[0]).toBeLessThan(16.5);
  expect(loose).toEqual([]);
  expect(floor).toBeGreaterThan(-1e-3);
  expect(peak).toBeLessThanOrEqual(10);
  expect(calls(insatiable)).toBeLessThanOrEqual(7);
});

import { expect, it } from 'vitest';
import verdict from '../src/content/bosses/verdict';
import { buildModel, paintAllied } from '../src/entities/enemies';
import { audit } from './fixtures/light-solids';
import { calls, film } from './fixtures/moving-solids';
import entry from '../tools/creature-viewer/entries/bosses/verdict';

it.each(['black', 'yellow', 'red'] as const)('seats every %s the Verdict part without shared planes', tier => {
  const { close, loose, floor } = audit(verdict, tier);
  expect(close).toEqual([]);
  expect(loose).toEqual([]);
  expect(floor).toBeCloseTo(0);
});

it('keeps the definition, the signal and the halos of the Verdict', () => {
  expect(verdict).toMatchObject({ surface: '01L', size: [1.6, 2.6], speed: 0.9, contactDamage: 8 });
  expect([verdict.minFloor, verdict.maxFloor]).toEqual([6, 6]);
  for (const model of [entry.before, verdict.model]) {
    const v = buildModel({ ...verdict, model }, 'black', true, true);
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

it.each(['black', 'yellow', 'red'] as const)('brings its gavel down when the accusation leaves in %s', tier => {
  const { extremes, floor, loose, peak } = film(verdict, [{ seconds: 2, pulse: 0, to: 0.5 }, { seconds: 1, pulse: 0, to: 0.25 }], tier);
  expect(extremes.gavel!.y[1]).toBeGreaterThan(23.5);
  expect(extremes.gavel!.turn[0]).toBeCloseTo(-0.95);
  const dodge = film(verdict, [{ seconds: 0.3, pulse: 0, to: 1 }, { seconds: 0.4, pulse: 0.4 }, { seconds: 0.2, pulse: 0 }]);
  expect(dodge.extremes.gavel!.turn[0]).toBeCloseTo(0);
  expect(loose).toEqual([]);
  expect(floor).toBeGreaterThan(-1e-3);
  expect(peak).toBeLessThanOrEqual(10);
  expect(calls(verdict)).toBeLessThanOrEqual(6);
});

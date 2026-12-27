import { expect, it } from 'vitest';
import downpour from '../src/content/bosses/downpour';
import { buildModel, paintAllied } from '../src/entities/enemies';
import { audit } from './fixtures/light-solids';
import { calls, film } from './fixtures/moving-solids';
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
    entry.pose(v, 0.45, true);
    expect(v.group.scale.x).toBeGreaterThan(1.1);
    paintAllied(v, true, true);
    paintAllied(v, false, false);
    expect(colours()).toEqual(hostile);
  }
});

it.each(['black', 'yellow', 'red'] as const)('wrings its crown to rain and stretches its bolt only for lightning in %s', tier => {
  const { extremes, floor, loose, peak } = film(downpour, [{ seconds: 1 }, { seconds: 0.45, move: 1, state: 'windup', pulse: 0, to: 1 }, { seconds: 1.6, move: 1, state: 'act', pulse: 0 }], tier);
  expect(extremes.crown!.tall[0]).toBeLessThan(0.6);
  expect(extremes.crown!.tall[1]).toBeGreaterThan(1.4);
  expect(extremes.bolt!.tall).toEqual([1, 1]);
  const storm = film(downpour, [{ seconds: 0.8, stage: 1, move: 2, state: 'windup', pulse: 0, to: 1 }, { seconds: 0.5, stage: 1, move: 2, state: 'act', pulse: 0 }]);
  expect(storm.extremes.bolt!.tall[0]).toBeLessThan(0.5);
  expect(storm.extremes.bolt!.tall[1]).toBeCloseTo(1.4);
  expect(storm.floor).toBeGreaterThan(0);
  expect(loose).toEqual([]);
  expect(floor).toBeGreaterThan(-1e-3);
  expect(peak).toBeLessThanOrEqual(10);
  expect(calls(downpour)).toBeLessThanOrEqual(13);
});

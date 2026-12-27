import { expect, it } from 'vitest';
import grudge from '../src/content/bosses/grudge';
import { buildModel, paintAllied } from '../src/entities/enemies';
import { audit } from './fixtures/light-solids';
import { emit, extraCalls, hold, perform } from './fixtures/boss-motion';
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
    entry.pose(v, 0.1, true);
    expect(v.group.scale.x).toBeGreaterThan(1.1);
    paintAllied(v, true, true);
    paintAllied(v, false, false);
    expect(colours()).toEqual(hostile);
  }
});

it('flings both blades of the Grudge as it erupts and takes them back', () => {
  const erupt = perform(grudge, emit(1, 2.2, 2.1));
  expect(erupt.at(0.5 + 0.12).joint.sword.lift).toBeGreaterThan(15);
  for (const blade of ['sword', 'arrow']) expect(erupt.at(0.5 + 1).joint[blade].size).toBeLessThan(0.01);
  expect(erupt.at(0.5 + 1.8).joint.sword).toMatchObject({ size: 1 });
  expect(erupt.at(0.5 + 1.8).joint.sword.lift).toBeLessThan(2.5);
  expect(erupt.peak).toBeLessThanOrEqual(8);
  const pop = perform(grudge, emit(0, 3.5, 3));
  expect(pop.at(0.5 + 0.85).joint.sword.lift).toBeGreaterThan(2);
  expect(pop.at(0.5 + 0.93).joint.sword.lift).toBeLessThan(0);
  const rush = perform(grudge, [...hold(0.7, p => ({ state: 'aim', stage: 2, pulse: p })), ...hold(0.8, { state: 'run', stage: 2 }), ...hold(1.6, { state: 'stun', stage: 2 })]);
  expect(rush.at(1.3).joint.sword.x).toBeGreaterThan(0.6);
  for (const { floor, loose } of [pop, rush]) {
    expect(floor).toBeGreaterThanOrEqual(-1e-6);
    expect(loose).toEqual([]);
  }
  expect(extraCalls(grudge)).toBe(2);
});

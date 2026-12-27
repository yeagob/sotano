import { expect, it } from 'vitest';
import furnace from '../src/content/bosses/furnace';
import { buildModel, paintAllied } from '../src/entities/enemies';
import { audit } from './fixtures/light-solids';
import { emit, extraCalls, perform } from './fixtures/boss-motion';
import entry from '../tools/creature-viewer/entries/bosses/furnace';

it.each(['black', 'yellow', 'red'] as const)('seats every %s the Furnace part without shared planes', tier => {
  const { close, loose, floor } = audit(furnace, tier);
  expect(close).toEqual([]);
  expect(loose).toEqual([]);
  expect(floor).toBeCloseTo(0);
});

it('keeps the definition, the signal and the halos of the Furnace', () => {
  expect(furnace).toMatchObject({ surface: '01L', size: [1.4, 2.6], speed: 0.8, contactDamage: 8 });
  expect([furnace.minFloor, furnace.maxFloor]).toEqual([7, 8]);
  for (const model of [entry.before, furnace.model]) {
    const v = buildModel({ ...furnace, model }, 'black', true, true);
    expect(v.parts.get('core')!.length).toBeGreaterThanOrEqual(2);
    expect(v.halos).toHaveLength(3);
    const colours = () => v.paints.map(p => p.mat.color.getHex());
    const hostile = colours();
    entry.pose(v, 0.1, true);
    expect(v.group.scale.x).toBeGreaterThan(1.1);
    paintAllied(v, true, true);
    paintAllied(v, false, false);
    expect(colours()).toEqual(hostile);
  }
});

it('draws the room in, coughs and bursts with the three attacks of the Furnace', () => {
  const pull = perform(furnace, emit(0, 5, 4.9)), blaze = perform(furnace, emit(1, 1.8, 1.7)), ring = perform(furnace, emit(2, 2.4, 2.3));
  expect(pull.at(0.5 + 2).joint.door.y).toBeLessThan(-0.5);
  expect(pull.at(0.5 + 4.2).joint.door.y).toBeCloseTo(0, 1);
  expect(pull.at(0.5 + 0.85).joint.door.y).toBeLessThan(-0.5);
  expect(blaze.at(0.48).joint.flue.size).toBeLessThan(0.75);
  expect(blaze.at(0.5 + 0.05).joint.flue.size).toBeGreaterThan(1.2);
  expect(ring.at(0.5 + 0.5).joint.door.y).toBeGreaterThan(0.45);
  expect(ring.at(0.5 + 0.65).joint.door.y).toBeLessThan(-0.5);
  for (const { floor, loose, peak } of [pull, blaze, ring]) {
    expect(floor).toBeGreaterThanOrEqual(-1e-6);
    expect(loose).toEqual([]);
    expect(peak).toBeLessThanOrEqual(10);
  }
  expect(extraCalls(furnace)).toBe(3);
});

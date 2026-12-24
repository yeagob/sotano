import { expect, it } from 'vitest';
import impostor from '../src/content/bosses/impostor';
import { buildModel, paintAllied } from '../src/entities/enemies';
import { audit } from './fixtures/light-solids';
import { emit, extraCalls, hold, perform } from './fixtures/boss-motion';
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
    entry.pose(v, 0.1, true);
    expect(v.group.scale.x).toBeGreaterThan(1.1);
    paintAllied(v, true, true);
    paintAllied(v, false, false);
    expect(colours()).toEqual(hostile);
  }
});

it('turns the smile of the Impostor over when it is found out', () => {
  const ring = perform(impostor, emit(2, 2.4, 2.3)), call = perform(impostor, emit(1, 6, 3));
  const rush = perform(impostor, [...hold(0.7, p => ({ state: 'aim', pulse: p })), ...hold(0.8, { state: 'run' }), ...hold(1.2, { state: 'stun' }), ...hold(0.6, { state: 'move' })]);
  expect(ring.at(0.5 + 0.4).joint.smile.size).toBeGreaterThan(1.2);
  expect(ring.at(0.5 + 0.68).joint.smile.z).toBeGreaterThan(2.8);
  expect(ring.at(0.5 + 1.9).joint.smile.z).toBeCloseTo(0, 1);
  expect(call.at(0.5 + 0.2).joint.smile.z).toBeGreaterThan(2.8);
  expect(rush.at(1.9).joint.smile.z).toBeGreaterThan(2.8);
  expect(rush.at(3.2).joint.smile.z).toBeCloseTo(0, 1);
  for (const { floor, peak } of [ring, call, rush]) {
    expect(floor).toBeGreaterThanOrEqual(-1e-6);
    expect(peak).toBeLessThanOrEqual(8);
  }
  expect(extraCalls(impostor)).toBe(1);
});

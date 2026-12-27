import { expect, it } from 'vitest';
import oldRule from '../src/content/bosses/old-rule';
import { buildModel, paintAllied } from '../src/entities/enemies';
import { audit } from './fixtures/light-solids';
import { emit, extraCalls, hold, perform } from './fixtures/boss-motion';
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
    entry.pose(v, 0.1, true);
    expect(v.group.scale.x).toBeGreaterThan(1.1);
    paintAllied(v, true, true);
    paintAllied(v, false, false);
    expect(colours()).toEqual(hostile);
  }
});

it('swings the ruler of the Old Rule onto the floor as its strike lands', () => {
  const swing = perform(oldRule, emit(1, 2.4, 2.3));
  expect(swing.at(0.5 + 0.7).joint.ruler.lift).toBeGreaterThan(5);
  expect(swing.at(0.5 + 1.02).joint.ruler.x).toBeGreaterThan(1.6);
  expect(swing.at(0.5 + 2.1).joint.ruler.x).toBeCloseTo(0, 1);
  expect(swing.frames.findIndex(f => f.motes) / 60).toBeCloseTo(1.5, 1);
  const rap = perform(oldRule, emit(0, 4, 3));
  expect(rap.at(0.5 + 0.6).joint.ruler.lift).toBeGreaterThan(6);
  expect(rap.at(0.5 + 0.81).joint.ruler).toMatchObject({ x: 0 });
  const lance = perform(oldRule, [...hold(0.6, p => ({ state: 'aim', stage: 2, pulse: p })), ...hold(0.6, { state: 'run', stage: 2 }), ...hold(1.2, { state: 'stun', stage: 2 })]);
  expect(lance.at(1.1).joint.ruler.x).toBeGreaterThan(1.2);
  for (const { floor, loose, peak } of [swing, rap, lance]) {
    expect(floor).toBeGreaterThan(-0.5);
    expect(loose).toEqual([]);
    expect(peak).toBeLessThanOrEqual(6);
  }
  expect(extraCalls(oldRule)).toBe(1);
});

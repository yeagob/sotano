import { expect, it } from 'vitest';
import inertia from '../src/content/bosses/inertia';
import { buildModel, paintAllied } from '../src/entities/enemies';
import { audit } from './fixtures/light-solids';
import { extraCalls, hold, perform } from './fixtures/boss-motion';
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

it('lets the sprout of Inertia lag behind the roll and whip on when it stops', () => {
  const roll = perform(inertia, [...hold(3.6, { state: 'move', pulse: 0.05 }), ...hold(0.6, p => ({ state: 'windup', pulse: p })),
    ...hold(1, (_, t) => ({ state: 'act', act: t, move: 1, pulse: 0.6, speed: Math.min(10, t * 60) })), ...hold(1, { state: 'recover' })]);
  const lean = (from: number, to: number) => roll.frames.slice(from * 60, to * 60).map(f => f.joint.sprout.x);
  expect(Math.max(...lean(0, 3.6).map(Math.abs))).toBeLessThan(0.02);
  expect(roll.at(4.15).joint.brow.lift).toBeGreaterThan(2);
  expect(roll.at(4.15).joint.sprout.x).toBeLessThan(-0.4);
  expect(Math.min(...lean(4.2, 4.6))).toBeLessThan(-0.65);
  expect(Math.max(...lean(5.2, 5.6))).toBeGreaterThan(0.5);
  expect(roll.floor).toBeGreaterThanOrEqual(-1e-6);
  expect(roll.loose).toEqual([]);
  expect(roll.peak).toBeLessThanOrEqual(5);
  expect(extraCalls(inertia)).toBe(3);
});

import { expect, it } from 'vitest';
import shadow from '../src/content/bosses/shadow';
import { buildModel, paintAllied } from '../src/entities/enemies';
import { audit } from './fixtures/light-solids';
import { calls, film } from './fixtures/moving-solids';
import { shadowTell } from '../src/content/bosses/shadow-tell';
import entry from '../tools/creature-viewer/entries/bosses/shadow';

it.each(['black', 'yellow', 'red'] as const)('seats every %s the Shadow part without shared planes', tier => {
  const { close, loose, floor } = audit(shadow, tier);
  expect(close).toEqual([]);
  expect(loose).toEqual([]);
  expect(floor).toBeCloseTo(0);
});

it('keeps the definition, the signal and the halos of the Shadow', () => {
  expect(shadow).toMatchObject({ surface: '01L', size: [0.34, 1.8], speed: 2.4, contactDamage: 8 });
  expect([shadow.minFloor, shadow.maxFloor]).toEqual([9, 9]);
  for (const model of [entry.before, shadow.model]) {
    const v = buildModel({ ...shadow, model }, 'black', true, true);
    expect(v.parts.get('tell')!.length).toBe(1);
    expect(v.halos).toHaveLength(1);
    const colours = () => v.paints.map(p => p.mat.color.getHex());
    const hostile = colours();
    entry.pose(v, 1.3, true);
    paintAllied(v, true, true);
    paintAllied(v, false, false);
    expect(colours()).toEqual(hostile);
  }
});

it.each(['black', 'yellow', 'red'] as const)('sends its cast ahead of a stroke and dips its hood with each shot in %s', tier => {
  const tell = shadowTell(0);
  const { extremes, floor, loose, peak } = film(shadow, [{ seconds: 1 }, { seconds: 1, cue: () => { tell.strokes++; tell.lead = 0.4; } }, { seconds: 0.3, cue: () => { tell.ready = 0.02; } }, { seconds: 0.6, cue: () => { tell.shots++; tell.ready = 9; } }], tier);
  expect(extremes.cast!.spin[1]).toBeGreaterThan(2.4);
  expect(extremes.hood!.turn[0]).toBeLessThan(-0.2);
  expect(extremes.hood!.turn[1]).toBeGreaterThan(0.25);
  expect(loose).toEqual([]);
  expect(floor).toBeGreaterThan(-1e-3);
  expect(peak).toBeLessThanOrEqual(10);
  expect(calls(shadow)).toBeLessThanOrEqual(calls({ ...shadow, joints: undefined, motion: undefined, model: shadow.model.map(p => ({ ...p, joint: undefined })) }) + 2);
});

it('tells its ring, bomb and missile apart, and holds a bounded aim while it waits', () => {
  const tell = shadowTell(0);
  const run = (cue: () => void) => film(shadow, [{ seconds: 0.5 }, { seconds: 0.45, cue }], 'black').extremes;
  tell.ready = 9;
  expect(run(() => { tell.rings++; }).cast!.spin[1]).toBeGreaterThan(5);
  expect(run(() => { tell.bombs++; }).hood!.turn[1]).toBeGreaterThan(0.35);
  expect(run(() => { tell.missiles++; }).hood!.turn[0]).toBeLessThan(-0.35);
  expect(run(() => { tell.ready = -5; }).hood!.turn[0]).toBeGreaterThan(-0.3);
  tell.ready = 9;
});

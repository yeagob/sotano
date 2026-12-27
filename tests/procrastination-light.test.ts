import { expect, it } from 'vitest';
import { Mesh } from 'three';
import big, { procrastinationB as excuse, procrastinationC as lesser } from '../src/content/enemies/procrastination';
import { buildModel } from '../src/entities/enemies';
import { act, calls } from './fixtures/projection-motion';
import { inspect } from './projection-light-check';

const forms = [big, excuse, lesser];

it('keeps every box, cord and leg seated and every plane clear in the three forms', () => {
  for (const def of forms) for (const tier of ['black', 'yellow', 'red'] as const) for (let i = -10; i <= 10; i++) {
    const { floor, ...rest } = inspect(def, tier, { legL: i / 20, legR: -i / 20 });
    expect(rest, def.id + tier + i).toEqual({ clashes: [], loose: [] });
    expect(floor, def.id + tier + i).toBeGreaterThanOrEqual(-1e-6);
  }
});

it('carries two parcels in the big form and two small boxes in the excuse, the colours they leave with', () => {
  const count = (def: typeof big, of: typeof big) => def.model.filter(p => p.color === of.model[0]!.color).length;
  expect(count(big, excuse)).toBe(2);
  expect(count(excuse, lesser)).toBe(2);
  expect(big.split).toEqual([excuse.id, excuse.id]);
  expect(excuse.split).toEqual([lesser.id, lesser.id]);
});

it('keeps the numbers, both tells and a small draw', () => {
  expect(forms.map(d => [d.surface, d.hp, d.speed, d.size, d.contactDamage, d.cost, d.splitOnHit])).toEqual([
    ['01L', 36, 0.9, [0.3, 0.9], 3, 2, true],
    ['01L', 18, 1.4, [0.3 * 0.75, 0.9 * 0.75], 3, 1, true],
    ['01L', 8, 1.9, [0.15, 0.45], 3, 1, false],
  ]);
  expect(forms.map(d => buildModel(d, 'black', true, true)).map(v => [v.parts.get('tell')?.length, v.halos.length,
    v.group.children.filter(m => m instanceof Mesh).length])).toEqual([[2, 2, 3], [2, 2, 3], [2, 2, 5]]);
});

it('heaves its pile up, drags it behind the rush and dozes off, in the three forms', () => {
  expect(forms.map(calls)).toEqual([2, 1, 1]);
  for (const def of forms) for (const tier of ['black', 'yellow', 'red'] as const) {
    const beats = [{ for: 0.3, speed: 1 }, { for: 0.6, ramp: true }, { for: 0.5, pulse: 0.35, speed: 2.4 }, { for: 1.3 }, { for: 0.8, speed: 1 }];
    const a = act(def, tier, beats);
    expect(a.last(0).turn).toEqual([0, 0, 0]);
    expect(a.last(1).grow.y).toBeGreaterThan(1.12);
    expect(Math.max(...a.at(1).map(f => Math.max(f.turn[0], f.turn[2])))).toBeGreaterThan(0.12);
    expect(a.last(2).turn[0]).toBeLessThan(-0.3);
    expect(a.last(3).turn[2]).toBeGreaterThan(0.12);
    expect(a.floor).toBeGreaterThanOrEqual(-0.001);
    expect(a.loose, def.id + tier).toEqual([]);
    expect(a.motes.length > 0).toBe(def === big);
    expect(a.peak).toBeLessThanOrEqual(2);
  }
  const lid = act(big, 'black', [{ for: 0.6, ramp: true }, { for: 1.2 }], 4, 'eyelid');
  expect(lid.last(0).at.y).toBeGreaterThan(5.3);
  expect(lid.last(1).at.y).toBeLessThan(3.5);
});

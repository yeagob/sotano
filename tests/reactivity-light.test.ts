import { expect, it } from 'vitest';
import { Mesh } from 'three';
import reactivity from '../src/content/enemies/reactivity';
import { buildModel } from '../src/entities/enemies';
import { inspect } from './projection-light-check';

it('keeps the ram, its horns and the sprout it guards seated at every stride', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) for (let i = -10; i <= 10; i++) {
    const r = inspect(reactivity, tier, { legL: i / 20, legR: -i / 20 });
    expect(r, `${tier} ${i}`).toMatchObject({ clashes: [], loose: [] });
    expect(r.floor).toBeGreaterThanOrEqual(-1e-6);
  }
});

it('keeps its numbers, both tells and a small draw', () => {
  expect(reactivity).toMatchObject({ surface: '01L', hp: 48, speed: 1, size: [0.42, 0.9], contactDamage: 4, breaks: { tier: 1, power: 6 } });
  const v = buildModel(reactivity, 'black', true, true);
  expect(v.parts.get('tell')).toHaveLength(2);
  expect(v.halos).toHaveLength(2);
  expect(v.group.children.filter(m => m instanceof Mesh)).toHaveLength(5);
});

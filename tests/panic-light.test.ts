import { expect, it } from 'vitest';
import { Mesh } from 'three';
import panic from '../src/content/enemies/panic';
import { buildModel } from '../src/entities/enemies';
import { inspect } from './projection-light-check';

it('keeps the split shell, the stitches and the legs seated and every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) for (let i = -10; i <= 10; i++)
    expect(inspect(panic, tier, { legL: i / 20, legR: -i / 20 }), tier + i).toEqual({ clashes: [], loose: [], floor: 0 });
});

it('keeps its numbers, both eyes, the captive light and a small draw', () => {
  expect(panic).toMatchObject({ surface: '01L', hp: 14, speed: 2.4, size: [0.38, 0.9], contactDamage: 0, cost: 2 });
  const v = buildModel(panic, 'black', true, true);
  expect(['eye', 'core', 'legL', 'legR'].map(k => v.parts.get(k)?.length)).toEqual([2, 1, 1, 1]);
  expect(v.halos).toHaveLength(2);
  expect(v.tells).toHaveLength(1);
  expect(v.group.children.filter(m => m instanceof Mesh)).toHaveLength(7);
});

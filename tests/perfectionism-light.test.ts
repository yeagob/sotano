import { expect, it } from 'vitest';
import def from '../src/content/enemies/perfectionism';
import { TX } from '../src/enemies/types';
import { tierModel } from '../src/enemies/tiers';
import { buildModel, paintAllied } from '../src/entities/enemies';
import entry from '../tools/creature-viewer/entries/enemies/perfectionism';
import { drawn, lowest, shimmers } from './helpers/light-model';
import { inspect } from './projection-light-check';

it('keeps the plinth, the plates and the swinging legs seated with every plane clear', () => {
  for (const tier of ['black', 'yellow', 'red'] as const) {
    for (let i = -10; i <= 10; i++)
      expect(inspect(def, tier, { legL: i / 20, legR: -i / 20 }), tier + i).toEqual({ clashes: [], loose: [], floor: 0 });
    expect(shimmers({ ...def, model: tierModel(def, tier) }), tier).toEqual([]);
  }
});

it('keeps its numbers, its parts, its eye light and a small draw', () => {
  expect(def).toMatchObject({ hp: 28, speed: 0.8, size: [0.4, 1.4], contactDamage: 4, cost: 3, shell: { plates: 6, plateHp: 4 }, behaviour: { name: 'square-punch' }, surface: '01L' });
  const view = buildModel(def, 'black', true, true);
  expect(['plate', 'tell', 'legL', 'legR'].map(k => view.parts.get(k)?.length)).toEqual([6, 2, 1, 1]);
  expect(view.halos).toHaveLength(2);
  expect(drawn(view)).toEqual({ calls: 11, triangles: 278 });
});

it('has six equal plates in front of the body and a single crooked one', () => {
  const plates = def.model.filter(p => p.name === 'plate'), body = def.model.find(p => p.name === 'body')!;
  expect(new Set(plates.map(p => p.size.join())).size).toBe(1);
  expect(plates.filter(p => p.rot)).toHaveLength(1);
  for (const p of plates) expect((p.pos[2] + p.size[2] / 2) / TX).toBeGreaterThan((body.pos[2] + body.size[2] / 2) / TX + 1);
});

it('stays on its plinth through the walk, the wind-up, the dash and the rest', () => {
  const view = buildModel(def, 'black', true, true);
  for (const [t, state] of [[0.2, 'walk'], [1.08, 'tell'], [2, 'dash'], [3, 'rest']] as const) {
    expect(entry.pose(view, t, true)).toBe(state);
    expect(lowest(view)).toBeCloseTo(0);
  }
});

it('restores its hostile colours after an alliance and a frost', () => {
  const view = buildModel(def, 'black', true, true);
  const colours = () => view.paints.map(p => p.mat.color.getHex());
  const original = colours();
  paintAllied(view, true);
  expect(colours()).not.toEqual(original);
  paintAllied(view, false, true);
  paintAllied(view, false, false);
  expect(colours()).toEqual(original);
});

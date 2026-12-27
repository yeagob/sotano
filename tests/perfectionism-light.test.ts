import { expect, it } from 'vitest';
import def from '../src/content/enemies/perfectionism';
import { TX } from '../src/enemies/types';
import { tierModel } from '../src/enemies/tiers';
import { buildModel, paintAllied } from '../src/entities/enemies';
import entry from '../tools/creature-viewer/entries/enemies/perfectionism';
import { drawn, lowest, shimmers } from './helpers/light-model';
import { act, calls } from './fixtures/projection-motion';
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
  expect(drawn(view)).toEqual({ calls: 12, triangles: 278 });
});

it('has six equal plates in front of the body and a single crooked one', () => {
  const plates = def.model.filter(p => p.name === 'plate'), body = def.model.find(p => p.name === 'body')!;
  expect(new Set(plates.map(p => p.size.join())).size).toBe(1);
  expect(plates.filter(p => p.rot)).toHaveLength(1);
  for (const p of plates) expect((p.pos[2] + p.size[2] / 2) / TX).toBeGreaterThan((body.pos[2] + body.size[2] / 2) / TX + 1);
});

it('stays on its plinth through the walk, the wind-up, the dash and the rest', () => {
  const view = buildModel(def, 'black', true, true);
  for (const [t, state] of [[0.02, 'walk'], [0.5, 'tell'], [1.2, 'dash'], [2, 'rest']] as const) {
    expect(entry.pose(view, t, true)).toMatchObject({ state });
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

it('squares its crooked plate, drops it after the dash and hangs it back crooked', () => {
  expect(calls(def)).toBe(1);
  for (const tier of ['black', 'yellow', 'red'] as const) {
    const a = act(def, tier, [{ for: 0.3 }, { for: 0.76, ramp: true }, { for: 0.75, pulse: 1 }, { for: 0.7 }, { for: 1 }], 4, 'plate5');
    expect(a.last(0).turn[2]).toBeCloseTo(0);
    expect(a.at(1).at(-3)!.turn[0]).toBeLessThan(-0.6);
    expect(a.last(2).turn[0]).toBeCloseTo(0);
    expect(a.last(2).turn[2]).toBeCloseTo(0.16);
    expect(a.last(3).at.y).toBeCloseTo(0.75);
    expect(a.last(4).at.y).toBeCloseTo(17.5);
    expect(a.floor).toBeGreaterThanOrEqual(-0.01);
    expect(a.motes).toEqual([]);
  }
});

it('sheds all six plates for good once a hit reaches the core, and never for love', () => {
  const hit = { for: 0.15, flash: 0.15 };
  const shut = act(def, 'black', [{ for: 0.2, health: 0.5 }, { ...hit, health: 0.5 }, { for: 0.2, health: 0.5 }, { ...hit, health: 0.6 }, { for: 1, health: 0.6 }], 4, 'plate0');
  expect(shut.last(4).at.y).toBeCloseTo(8.5);
  const broken = [{ for: 0.2, health: 0.5 }, { ...hit, health: 0.4 }, { for: 0.8, health: 0.4 }, { for: 2, health: 0.4 }];
  for (let i = 0; i < 6; i++) {
    const a = act(def, 'black', broken, 4, 'plate' + i);
    expect(a.last(2).at.y).toBeCloseTo(0.75);
    expect(a.last(3).grow.x).toBeLessThan(0.01);
    expect(a.floor).toBeGreaterThanOrEqual(-0.01);
  }
});

it('still announces its dash with the rule once its plates are gone', () => {
  const a = act(def, 'black', [{ for: 0.1, health: 0.5 }, { for: 0.15, flash: 0.15, health: 0.4 }, { for: 2, health: 0.4 },
    { for: 0.76, ramp: true, health: 0.4 }, { for: 0.5, pulse: 1, health: 0.4 }, { for: 0.6, health: 0.4 }], 4, 'rule');
  expect(a.last(2).at.y).toBeCloseTo(18);
  expect(a.at(3).at(-3)!.at.y).toBeGreaterThan(24);
  expect(a.last(4).turn[0]).toBeLessThan(-0.3);
  expect(a.last(5).turn[0]).toBeCloseTo(0);
  expect(a.floor).toBeGreaterThanOrEqual(-0.01);
});

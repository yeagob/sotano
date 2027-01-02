import { TX, defineEnemy, type ModelPart } from '../../../src/enemies/types';
import type { Motion } from '../../../src/render/rig';
import { pal, type PalToken } from '../../../src/content/palette';

type Triple = [number, number, number];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
const box = (pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart => ({ pos: blocks(pos), size: blocks(size), color: pal(token), ...extra });
const both = (make: (s: -1 | 1) => ModelPart[]) => [...make(-1), ...make(1)];
const on = (joint: string, parts: ModelPart[]) => parts.map(p => ({ ...p, joint }));

const model: ModelPart[] = [
  ...on('cloak', [
    box([0, 1.6, 0], [8.4, 1.6, 6.8], 'mat.leaf.dark'),
    box([0, 1.6, 0], [7, 1.8, 8.2], 'mat.leaf.dark'),
    box([0, 3.4, 0], [7, 2.4, 5.8], 'mat.leaf.base'),
    box([0, 3.4, 0], [5.8, 2.4, 7], 'mat.leaf.base'),
    box([0, 5.8, 0], [5.4, 2.8, 5], 'mat.leaf.base'),
    ...both(s => [box([s * 3.5, 4, 0.4], [1.2, 4.4, 3.4], 'mat.leaf.hi', { rot: [0, 0, s * 0.3] })]),
  ]),
  ...on('seed', [
    box([0, 4.9, 3.3], [1.7, 2.6, 1.3], 'light.core', { glow: true }),
    box([0, 4.9, 3.3], [2.6, 1.6, 1.1], 'light.hot', { glow: true }),
  ]),
  ...on('nut', [
    box([0, 11.4, -0.4], [9.2, 6, 8], 'copper.dark'),
    box([0, 11.4, -0.4], [8, 8, 8.8], 'copper.dark'),
    box([0, 11.6, -0.6], [6.6, 9.8, 7], 'copper.dark'),
    box([0, 11.9, -0.8], [4.4, 11.4, 5], 'copper.dark'),
    box([0, 12, -4.8], [1.1, 7.6, 0.9], 'mat.bough.dark'),
    box([0, 16.7, 0.2], [1.1, 1.2, 5.6], 'mat.bough.dark'),
    ...both(s => [
      box([s * 4.5, 11.2, -0.6], [0.8, 3.6, 3.2], 'mat.bough.dark'),
      box([s * 2.9, 15, -0.4], [0.8, 1.4, 4.6], 'copper.base'),
      box([s * 3.5, 11, 3.9], [1.1, 6.2, 1.6], 'copper.base'),
      box([s * 1.7, 14.6, 4], [3, 1.2, 1.5], 'copper.base'),
    ]),
    box([0, 7.7, 3.7], [5.4, 1, 1.5], 'copper.base'),
    box([0, 11, 3.6], [6, 6.6, 1], 'ink.void'),
    ...both(s => [box([s * 1.5, 10.9, 4.25], [1.3, 2.3, 0.35], 'light.core', { name: 'eye', glow: true })]),
  ]),
  ...on('sprout', [
    box([0, 18.2, 0], [0.7, 2.6, 0.7], 'living.hi'),
    box([-1.5, 20, 0], [3, 0.7, 1.7], 'mat.youngleaf.hi', { rot: [0, 0, -0.55] }),
    box([1.3, 19.6, 0], [2.4, 0.7, 1.5], 'mat.youngleaf.base', { rot: [0, 0, 0.5] }),
  ]),
  ...on('scarf', [
    box([0, 7.5, 0], [6.4, 1.3, 6], 'light.ember'),
    box([1.3, 7.3, -4], [2.5, 0.9, 2.8], 'light.ember'),
  ]),
  ...on('tailA', [box([1.3, 7.2, -6.8], [2.2, 0.8, 3.4], 'light.ember')]),
  ...on('tailB', [box([1.3, 7.1, -10], [1.9, 0.7, 3.4], 'light.gold')]),
  ...on('tailC', [box([1.3, 7, -13], [1.4, 0.6, 3], 'light.hot')]),
];

const motion: Motion = r => {
  const talk = r.signs?.talk ?? 0, breath = r.signs?.breath ?? 0, walk = r.signs?.walk ?? 0, joy = r.signs?.joy ?? 0, sleep = r.signs?.sleep ?? 0;
  const float = walk * (0.9 + 0.25 * r.wave(0.9)) + breath * 2.2 + 0.25 * r.wave(0.3), lean = 0.3 * walk - 0.14 * breath + 0.34 * sleep;
  const wide = 1 + breath * 0.24 + 0.015 * r.wave(0.3);
  for (const j of ['cloak', 'seed', 'nut', 'sprout', 'scarf']) { r.turn(j, lean * (j === 'cloak' ? 0.5 : 1), 0, 0.03 * r.wave(0.21)); r.shift(j, 0, float - sleep * (j === 'cloak' ? 0 : 1.6), 0); }
  r.grow('cloak', wide + 0.08 * walk, 1 + breath * 0.1 - 0.1 * sleep, wide + 0.08 * walk);
  r.grow('nut', 1 + breath * 0.1, 1 + breath * 0.08 + talk * 0.03, 1 + breath * 0.1);
  const seed = (1 - 0.75 * sleep) * (0.75 + 0.07 * r.wave(0.4) + breath * 1.25 + talk * 0.55 + joy * 0.3);
  r.grow('seed', seed, seed, 1 + 0.2 * breath);
  r.grow('sprout', 1 + breath * 0.25, 1 + breath * 0.25, 1);
  r.turn('sprout', lean * 1.4 - walk * 0.5, 0, 0.1 * r.wave(0.31) + 0.16 * joy * r.wave(1.6));
  const droop = 0.75 * (1 - walk) * (1 - breath * 0.7), wave = (0.12 + 0.2 * walk) * r.wave(walk > 0.3 ? 1.5 : 0.5), ripple = (0.12 + 0.26 * walk) * r.wave(walk > 0.3 ? 1.5 : 0.5, 0.25);
  r.turn('tailA', -droop + wave, 0.2 * wave, 0); r.shift('tailA', 0, float, 0);
  r.turn('tailB', -droop * 1.1 + ripple, 0.3 * ripple, 0); r.shift('tailB', 0, float - 2.4 * droop, droop);
  r.turn('tailC', -droop * 1.1 - wave, -0.3 * wave, 0); r.shift('tailC', 0, float - 4.8 * droop, droop * 2.4);
  if (sleep > 0.5) r.express({ open: 0.1, cheek: 0 });
  else if (joy > 0.3) r.express({ open: 0.55, slant: 0.12, cheek: 0.5 });
  else if (breath > 0.15) r.express({ open: Math.max(0.12, 1 - breath * 1.2), slant: 0, cheek: 0 });
};

export const NUEZ = defineEnemy({
  id: 'nuez', kind: 'creature', responds: 'positive', name: 'Nuez', pattern: 'You', hp: 1, speed: 1, size: [0.35, 1.1], contactDamage: 0, cost: 99, minFloor: 0, maxFloor: 0,
  behaviour: { name: 'still', update() {} },
  model,
  joints: {
    cloak: blocks([0, 0.8, 0]), seed: blocks([0, 4.9, 3.2]), nut: blocks([0, 7.4, 0]), sprout: blocks([0, 17, 0]), scarf: blocks([0, 7.4, 0]),
    tailA: blocks([1.3, 7.3, -5.3]), tailB: blocks([1.3, 7.2, -8.4]), tailC: blocks([1.3, 7.1, -11.6]),
  },
  motion,
  face: { blink: 3.6, glance: 2 },
  surface: '01L',
});

import { TX, defineEnemy, type ModelPart } from '../../../src/enemies/types';
import type { Motion } from '../../../src/render/rig';
import { pal, type PalToken } from '../../../src/content/palette';

type Triple = [number, number, number];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
const box = (pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart => ({ pos: blocks(pos), size: blocks(size), color: pal(token), ...extra });
const both = (make: (s: -1 | 1) => ModelPart[]) => [...make(-1), ...make(1)];
const on = (joint: string, parts: ModelPart[]) => parts.map(p => ({ ...p, joint }));

const model: ModelPart[] = [
  ...both(s => [
    box([s * 2.6, 0.8, 0.6], [2.8, 1.6, 3.8], 'mat.bough.dark', { joint: s < 0 ? 'footL' : 'footR' }),
    box([s * 7, 5, 1.2], [1.6, 3.4, 1.9], 'mat.bough.hi', { joint: s < 0 ? 'handL' : 'handR' }),
  ]),
  ...on('nut', [
    box([0, 6.6, 0], [12.4, 6, 9.6], 'copper.base'),
    box([0, 6.6, 0], [11.2, 8.6, 10.4], 'copper.base'),
    box([0, 6.6, 0], [9.2, 10.6, 8.8], 'copper.base'),
    box([0, 6.6, 0], [9, 7, 12], 'copper.base'),
    box([0, 6.6, 0], [6.4, 12.2, 6.2], 'copper.base'),
    box([0, 6.4, 0], [12.9, 1.1, 7.2], 'mat.bough.dark'),
    box([0, 7.4, -5.9], [1.2, 8, 0.7], 'mat.bough.dark'),
    box([0, 12.9, 0], [3, 0.8, 3], 'mat.bough.dark'),
    box([0, 6.5, 5.7], [9.6, 7, 0.9], 'copper.hi'),
    box([0, 6.5, 5.75], [7.8, 8.4, 0.8], 'copper.hi'),
    ...both(s => [
      box([s * 2.5, 7.3, 6.15], [3.5, 4.6, 0.7], 'ink.void'),
      box([s * 2.5, 7.3, 6.6], [2.5, 3.5, 0.3], 'bone.paper', { name: 'eye', glow: true }),
      box([s * 4.3, 4.3, 6.2], [1.6, 1, 0.3], 'life.heart'),
    ]),
  ]),
  ...on('mouth', [box([0, 3.9, 6.15], [2.2, 1.1, 0.5], 'ink.void')]),
  ...on('sprout', [
    box([0, 14.2, 0], [0.9, 2.8, 0.9], 'living.hi'),
    box([-2.1, 16.2, 0], [4, 1, 2.9], 'mat.youngleaf.hi', { rot: [0, 0, -0.42] }),
    box([-4.3, 16.6, 0], [1.6, 0.9, 1.7], 'living.glow', { rot: [0, 0, 0.1] }),
    box([2.4, 16.6, 0], [4.8, 1, 3.1], 'mat.youngleaf.hi', { rot: [0, 0, 0.5] }),
    box([5, 17.4, 0], [1.7, 0.9, 1.8], 'living.glow', { rot: [0, 0, 0.1] }),
    box([0.1, 15.7, 0], [1.1, 1.1, 1.1], 'light.core', { glow: true }),
  ]),
];

const motion: Motion = r => {
  const talk = r.signs?.talk ?? 0, breath = r.signs?.breath ?? 0, walk = r.signs?.walk ?? 0, joy = r.signs?.joy ?? 0, sleep = r.signs?.sleep ?? 0;
  const step = r.t * 3.1, lift = walk * Math.abs(Math.sin(step * Math.PI)) * 1.7 + joy * Math.abs(r.wave(2.2)) * 3;
  const fat = 1 + breath * 0.34 + 0.02 * r.wave(0.4), tall = 1 + breath * 0.2 + talk * 0.1 - 0.05 * walk * Math.cos(step * Math.PI * 2) - 0.08 * sleep;
  const lean = walk * 0.1 * Math.sin(step * Math.PI), nod = 0.05 * r.wave(0.23) + 0.1 * walk - 0.16 * breath + 0.26 * sleep;
  for (const j of ['nut', 'mouth', 'sprout']) { r.turn(j, nod, 0, lean); r.shift(j, 0, lift + breath * 1.1, 0); }
  r.grow('nut', fat, tall, fat);
  r.grow('mouth', fat * (1 + talk * 0.5), tall * (0.35 + talk * 3.6 + breath * 1.4), fat * 1.02);
  r.grow('sprout', 1 + breath * 0.5, tall * (1 + 0.1 * talk), 1 + breath * 0.5);
  r.turn('sprout', nod * 1.2 + 0.12 * r.wave(0.7) - walk * 0.3, 0, lean * 2 + 0.14 * r.wave(0.31) + 0.25 * joy * r.wave(3));
  const swing = Math.sin(step * Math.PI) * walk;
  r.shift('footL', 0, Math.max(0, swing) * 1.6 + joy * lift * 0.5, swing * 2.2);
  r.shift('footR', 0, Math.max(0, -swing) * 1.6 + joy * lift * 0.5, -swing * 2.2);
  r.turn('handL', -swing * 0.9, 0, -0.2 - breath * 0.9 - joy * 2.1 - talk * 0.4);
  r.turn('handR', swing * 0.9, 0, 0.2 + breath * 0.9 + joy * 2.1 + talk * 0.4);
  r.shift('handL', -breath * 2, lift + breath, 0);
  r.shift('handR', breath * 2, lift + breath, 0);
  if (sleep > 0.5) r.express({ open: 0.08, cheek: 0 });
  else if (joy > 0.3) r.express({ open: 0.95, slant: 0, cheek: 0.55 });
  else if (breath > 0.15) r.express({ open: Math.max(0.1, 1 - breath * 1.3), slant: -0.1, cheek: 0.1 });
};

export const NUEZ = defineEnemy({
  id: 'nuez', kind: 'creature', responds: 'positive', name: 'Nuez', pattern: 'You', hp: 1, speed: 1, size: [0.35, 1], contactDamage: 0, cost: 99, minFloor: 0, maxFloor: 0,
  behaviour: { name: 'still', update() {} },
  model,
  joints: {
    nut: blocks([0, 1.5, 0]), mouth: blocks([0, 3.9, 0]), sprout: blocks([0, 12.8, 0]),
    footL: blocks([-2.6, 1.4, 0]), footR: blocks([2.6, 1.4, 0]), handL: blocks([-6.4, 6.6, 1.2]), handR: blocks([6.4, 6.6, 1.2]),
  },
  motion,
  face: { blink: 3.2, glance: 2.6 },
  surface: '01L',
});

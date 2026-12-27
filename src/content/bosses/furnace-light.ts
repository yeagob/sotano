import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { pal } from '../palette';
import { beat, ramp } from './beat';
import { box } from './resistance-light';

const dark = pal('copper.dark');
const copper = pal('copper.base');
const shine = pal('copper.hi');
const iron = pal('mat.stone.outline');
const socket = pal('ink.void');
const coal = pal('el.ember.dead');

export const furnaceLight: ModelPart[] = [
  box([-8, 1.5, 0], [4, 3, 16], iron),
  box([8, 1.5, 0], [4, 3, 16], iron),
  box([0, 14.5, 0], [22, 24, 18], copper, { name: 'body' }),
  box([0, 4, 0], [24, 4, 20], dark),
  box([0, 27.5, 0], [25, 3, 21], dark),
  box([0, 30, -1], [17, 4, 14], copper),

  box([6, 35, -3], [6, 9, 6], dark, { joint: 'flue' }),
  box([7.5, 40, -3], [9, 5, 8], copper, { rot: [0, 0, -0.25], joint: 'flue' }),

  box([0, 9.75, 9], [16, 14, 4], iron),
  box([0, 9.5, 10.5], [12, 10, 2], socket, { inlay: true }),
  box([0, 7.5, 11.5], [6, 5, 1], pal('cold.white'), { glow: true, name: 'core', eye: false }),
  box([-3.5, 12.75, 11.5], [2, 3, 1.5], iron),
  box([0, 13.25, 11.5], [2, 2, 1.5], iron),
  box([3.5, 12.75, 11.5], [2, 3, 1.5], iron),
  box([-10, 9.5, 15], [2, 13, 10], iron, { rot: [0, -0.45, 0], joint: 'door' }),

  box([-6, 21, 8.5], [6, 4, 2], socket, { inlay: true }),
  box([6, 21, 8.5], [6, 4, 2], socket, { inlay: true }),
  box([-5.5, 20.5, 9.5], [2, 2, 1], pal('cold.dim'), { glow: true, name: 'core' }),
  box([5.5, 20.5, 9.5], [2, 2, 1], pal('cold.dim'), { glow: true, name: 'core' }),
  box([-6, 23.75, 9.5], [8, 2, 3], shine, { rot: [0, 0, 0.18] }),
  box([6, 23.75, 9.5], [8, 2, 3], shine, { rot: [0, 0, -0.18] }),

  box([-6.5, 33, 4.75], [8, 8, 3], shine),
  box([-6.5, 33, 5.75], [6, 6, 2], pal('paper.base')),
  box([-5.5, 32, 6.75], [1, 4.5, 1], iron, { rot: [0, 0, -0.9], joint: 'needle' }),

  box([4, 1.5, 12], [5, 3, 5], coal),
  box([-2, 1.25, 10.5], [3, 2.5, 3], coal),
];

export const furnaceJoints = {
  flue: [6 * TX, 31 * TX, -3 * TX],
  needle: [-6.5 * TX, 33 * TX, 6.75 * TX],
  door: [-7.8 * TX, 9.5 * TX, 10.5 * TX],
} as const;

const smoke = pal('bone.faded');

export const furnaceMotion: Motion = r => {
  const b = beat(r), t = b.since;
  const load = Math.min(1, r.pulse * 2) ** 2;
  const breath = Math.max(0, r.wave(0.55)) ** 6;
  const draws = b.stage === 0 ? ramp(t, 0.7, 0.95) * (1 - ramp(t, 3.3, 3.6)) : 0;
  const opens = b.stage === 0 ? ramp(t, 0.1, 0.8) * (1 - ramp(t, 3.3, 3.6)) : 0;
  const packs = r.stage === 1 ? load * load : 0;
  const coughs = b.stage === 1 ? Math.exp(-7 * t) : 0;
  const shuts = b.stage === 2 ? ramp(t, 0, 0.4) * (t < 0.6 ? 1 : 0) : 0;
  const bursts = b.stage === 2 && t >= 0.6 ? Math.exp(-3 * (t - 0.6)) : 0;
  const strain = Math.max(draws, shuts) * r.wave(9);
  const kick = Math.max(coughs, bursts);

  r.grow('flue', 1 + 0.08 * breath + 0.12 * load - 0.07 * draws - 0.07 * kick + 0.02 * strain,
    1 - 0.06 * breath - 0.14 * load - 0.26 * packs + 0.08 * draws + 0.4 * kick);
  r.turn('flue', 0, 0, 0.07 * packs * r.wave(12));
  r.turn('door', 0, -0.6 * opens + 0.55 * shuts - 0.75 * bursts + 0.05 * strain, 0);
  r.turn('needle', 0, 0, 0.1 * r.wave(3.1) - 1.7 * load + 0.7 * draws - 1.2 * shuts + 0.4 * kick * r.wave(11));

  const puff = (size: number, lift: number) =>
    r.mote('flue', [6.5, 8, 0], { color: smoke, size, life: 1.3, v: [0.35, lift, 0], spread: 1, drift: 0.12 });
  if (draws > 0.5) {
    if (r.every(0.11)) r.mote(null, [0, 10, 40], { color: smoke, size: 1.6, life: 0.6, v: [0, -0.2, -2.9], spread: 7, drift: 0.1, len: 5 });
  } else if (b.stage === 1 && b.passed(r, 0.02) || b.stage === 2 && b.passed(r, 0.6)) for (let i = 0; i < 4; i++) puff(4, 1.1 + i * 0.35);
  else if (shuts === 0 && r.every(0.36)) puff(3, 0.8);
};

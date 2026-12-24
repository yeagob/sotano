import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { pal } from '../palette';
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
  box([0, 7.5, 11.5], [6, 5, 1], pal('cold.white'), { glow: true, name: 'core' }),
  box([-3.5, 12.75, 11.5], [2, 3, 1.5], iron),
  box([0, 13.25, 11.5], [2, 2, 1.5], iron),
  box([3.5, 12.75, 11.5], [2, 3, 1.5], iron),
  box([-10, 9.5, 15], [2, 13, 10], iron, { rot: [0, -0.45, 0] }),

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
} as const;

const smoke = pal('el.smoke');

export const furnaceMotion: Motion = r => {
  const puff = Math.max(0, r.wave(0.55)) ** 6;
  r.grow('flue', 1 + 0.1 * puff + 0.12 * r.pulse, 1 - 0.08 * puff + 0.1 * r.pulse);
  r.turn('needle', 0, 0, 0.12 * r.wave(3.1) + 0.05 * r.wave(7.3) - 0.5 * r.pulse);
  if (r.every(r.pulse > 0.3 ? 0.12 : 0.3)) {
    r.mote('flue', [6.5, 8, 0], { color: smoke, size: 3, life: 1.3, v: [0.35, 0.8, 0], spread: 1, drift: 0.12 });
  }
};

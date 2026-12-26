import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { pal } from '../palette';
import { box } from './resistance-light';
import { blow, strikeBeat } from './strike-beat';

const deep = pal('el.water.body');
const wave = pal('el.water.surface');
const foam = pal('el.water.foam');
const socket = pal('ink.void');
const light = pal('cold.white');

export const overwhelmLight: ModelPart[] = [
  box([0, 3, 0], [29, 6, 17], deep, { name: 'body' }),
  box([0, 13, -4.5], [26, 17, 8.5], deep),
  box([-3.5, 26, -4], [20, 14, 8.5], wave),
  box([-3.5, 35, -1], [21, 7, 13], wave, { joint: 'crest' }),
  box([10, 18.5, -4], [9, 11, 10], wave),
  box([-1, 9.5, -9.5], [23, 9, 6], wave),

  box([-4, 38.5, 4], [19, 4, 11], foam, { joint: 'crest' }),
  box([-4, 35.5, 9.5], [21, 6, 4], foam, { joint: 'crest' }),
  box([-11.5, 31, 9.5], [5, 6, 3], foam, { joint: 'crest' }),
  box([-4, 31.5, 9.75], [4, 4, 2.5], foam, { joint: 'crest' }),
  box([3, 30.5, 9.5], [5, 7, 3], foam, { joint: 'crest' }),
  box([10.5, 24.5, -2], [11, 3, 12], foam),
  box([12.5, 21.5, 3.5], [4, 4, 2.5], foam),
  box([-5, 2, 9], [16, 3.5, 3], foam),
  box([9, 1.5, 8.5], [8, 2.5, 3], foam),

  box([-9, 22.5, 0.5], [6, 6, 2], socket, { inlay: true }),
  box([-0.5, 22, 0.5], [5, 5, 2], socket, { inlay: true }),
  box([-8.5, 22.5, 1.5], [2, 2, 1], light, { glow: true, name: 'tell' }),
  box([-0.5, 22, 1.5], [2, 2, 1], light, { glow: true, name: 'tell' }),
  box([-4.5, 12.5, 0], [8, 8, 1.5], socket, { inlay: true }),
  box([-4.5, 10, 0.75], [5, 2, 1], wave, { glow: true, name: 'core', eye: false }),

  box([10.5, 27, -1], [8, 2.5, 4], pal('paper.base'), { rot: [0, 0, -0.2], joint: 'boat' }),
  box([11, 30, -1], [4, 5, 1.5], pal('paper.hi'), { rot: [0, 0, -0.2], joint: 'boat' }),
];

export const overwhelmJoints = {
  crest: [-3.5 * TX, 33 * TX, -6 * TX],
  boat: [10.5 * TX, 26 * TX, -TX],
} as const;

export const overwhelmMotion: Motion = r => {
  const beat = strikeBeat(r);
  const fall = blow(beat.since, 0.16, 0.6);
  const surge = r.state === 'act' && r.speed > 4 ? 0.2 : 0;
  r.turn('crest', Math.max(0.36 * fall, surge) - 0.2 * beat.wind * (1 - fall) + 0.02 * r.wave(0.35), 0, 0);
  r.shift('boat', 0, 0.35 * r.wave(0.5), 0);
  r.turn('boat', 0.16 * beat.wind - 0.3 * fall, 0, 0.07 * r.wave(0.5, 0.25) + 0.22 * fall);
  if (fall > 0.5 && r.every(0.04)) {
    r.mote('crest', [0, -2, 16], { color: foam, size: 2.5, life: 0.65, v: [0, 1.3, 1.6], spread: 8, drift: 0.6, falls: true });
  }
};

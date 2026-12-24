import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { pal } from '../palette';
import { box } from './resistance-light';
import { blow, strikeBeat } from './strike-beat';

const ink = pal('mat.stone.outline');
const bench = pal('mat.stone.dark');
const back = pal('paper.dark');
const sheet = pal('paper.base');
const wig = pal('paper.hi');
const socket = pal('ink.void');
const light = pal('cold.white');

export const verdictLight: ModelPart[] = [
  box([0, 1.5, 0], [36, 3, 15], ink),
  box([0, 9, 0], [32, 13, 11], bench, { name: 'body' }),
  box([0, 17, 0.5], [35, 3, 14], back),

  box([0, 28, -4.75], [9, 21, 3], back),
  box([-7, 26, -4.75], [3.5, 17, 2.5], sheet),
  box([7, 26, -4.75], [3.5, 17, 2.5], sheet),
  box([-11.5, 24, -4.75], [3.5, 13, 2.5], back),
  box([11.5, 24, -4.75], [3.5, 13, 2.5], back),
  box([-15.5, 22, -4.75], [3, 9, 2.5], sheet),
  box([15.5, 20.5, -4.75], [3, 9, 2], sheet, { rot: [0, 0, -0.35] }),

  box([0, 23.5, 0], [11, 11, 8], ink),
  box([0, 31, 0], [14, 5, 11], wig),
  box([-7, 27, 0.75], [4, 6, 9], wig),
  box([7, 27, 0.75], [4, 6, 9], wig),
  box([-7.5, 21.5, 1], [4.5, 6, 8], wig),
  box([7.5, 21.5, 1], [4.5, 6, 8], wig),
  box([0, 25.5, 4], [9, 4, 1.5], socket, { inlay: true }),
  box([-2.5, 25.5, 4.75], [2, 2, 1], light, { glow: true, name: 'tell' }),
  box([2.5, 25.5, 4.75], [2, 2, 1], light, { glow: true, name: 'tell' }),

  box([-8, 11.25, 7.5], [8, 15, 1.5], wig, { joint: 'sheet' }),
  box([-8, 2.5, 8.5], [9, 3, 3], sheet, { joint: 'sheet' }),
  box([-8.5, 14, 8], [5, 1, 1], ink, { joint: 'sheet' }),
  box([-9, 11, 8], [4, 1, 1], ink, { joint: 'sheet' }),

  box([13, 24, 5], [2, 13, 2], pal('mat.crate.base'), { rot: [0, 0, -0.35], joint: 'gavel' }),
  box([15.25, 30, 5], [9, 6, 6], pal('mat.crate.dark'), { rot: [0, 0, -0.35], joint: 'gavel' }),
];

export const verdictJoints = {
  gavel: [10.75 * TX, 18 * TX, 5 * TX],
  sheet: [-8 * TX, 18.5 * TX, 7.5 * TX],
} as const;

export const verdictMotion: Motion = r => {
  const beat = strikeBeat(r);
  const down = blow(beat.since, 0.2, 0.45);
  const raise = (r.state === 'aim' ? beat.wind : Math.min(1, 2 * beat.wind) ** 2) * (1 - down);
  r.turn('gavel', 0, 0, 0.3 * raise - 0.95 * down);
  r.shift('gavel', -2 * raise - 8 * down, 11 * raise + 1.5 * down, raise + 1.5 * down);
  r.turn('sheet', -0.22 * down - 0.02 * (1 + r.wave(0.4)), 0, 0);
  if (down === 1 && r.every(0.05)) {
    r.mote('sheet', [0, 0, 1], { color: sheet, size: 2, life: 1.2, v: [-0.9, 0.35, 0.8], spread: 3, drift: 0.3 });
  }
};

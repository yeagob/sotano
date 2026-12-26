import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { pal } from '../palette';
import { box } from './resistance-light';
import { blow, strikeBeat } from './strike-beat';

const belly = pal('cloth.cuff');
const mist = pal('cloth.base');
const storm = pal('cloth.base');
const vapour = pal('cloth.hi');
const crest = pal('cold.rim');
const socket = pal('ink.void');
const rain = pal('el.water.surface');
const foam = pal('el.water.foam');

export const downpourLight: ModelPart[] = [
  box([0, 25, 0], [27, 8, 26], storm, { name: 'body' }),
  box([0, 22, -1], [23, 4, 23], belly, { glow: true }),
  box([-3.5, 20.5, -4.5], [13, 4, 11], mist, { glow: true }),
  box([4.5, 20, 2.5], [11, 3.5, 12], mist, { glow: true }),
  box([-13, 25.5, -2], [6, 5, 17], vapour, { joint: 'crown' }),
  box([13.5, 24, 1], [5, 5, 14], storm, { joint: 'crown' }),
  box([1, 25.5, -13], [18, 5, 5], vapour, { joint: 'crown' }),
  box([-4.5, 30, -2], [19, 6, 16], storm, { joint: 'crown' }),
  box([-5, 32.5, -4], [9, 3, 9], crest, { joint: 'crown' }),
  box([7.5, 29.5, 2], [11, 4, 13], vapour, { joint: 'crown' }),

  box([-6, 24, 13.5], [7, 5, 2], socket, { inlay: true }),
  box([6, 24, 13.5], [7, 5, 2], socket, { inlay: true }),
  box([-5.5, 23.5, 14.5], [2, 2, 1], pal('cold.white'), { glow: true, name: 'tell' }),
  box([5.5, 23.5, 14.5], [2, 2, 1], pal('cold.white'), { glow: true, name: 'tell' }),
  box([-6.5, 27, 14], [9, 3, 4], vapour, { rot: [0, 0, 0.3] }),
  box([6.5, 27, 14], [9, 3, 4], vapour, { rot: [0, 0, -0.3] }),

  box([-7.5, 17.5, 13.5], [2, 9, 1.5], rain, { joint: 'tear' }),
  box([-7.5, 12.5, 13.5], [3, 2, 2.5], foam, { joint: 'tear' }),

  box([6, 19, -5], [1, 5, 1], rain),
  box([-4, 17, -8], [1, 6, 1], rain),
  box([9, 18, 5], [1, 6, 1], rain),

  box([2.5, 18, 4], [2.5, 6, 2.5], foam, { rot: [0, 0, -0.45], glow: true, name: 'core', eye: false, joint: 'bolt' }),
  box([2, 13.5, 4], [2, 6, 2], foam, { rot: [0, 0, 0.5], glow: true, name: 'core', eye: false, joint: 'bolt' }),
  box([2.5, 9.5, 4], [1.5, 5, 1.5], foam, { rot: [0, 0, -0.35], glow: true, name: 'core', eye: false, joint: 'bolt' }),
];

export const downpourJoints = {
  crown: [0, 27 * TX, 0],
  bolt: [2.5 * TX, 21 * TX, 4 * TX],
  tear: [-7.5 * TX, 22 * TX, 13.5 * TX],
} as const;

const lightning = (stage: number, move: number, count: number) =>
  stage === 1 ? move === 2 || (move === 0 && count < 3) : stage === 2 && (move === 2 || (move === 0 && count === 3));

export const downpourMotion: Motion = r => {
  const beat = strikeBeat(r);
  const acting = r.state === 'act';
  const charged = lightning(r.stage, r.move, r.state === 'windup' ? 1 : beat.count + (r.pulse > 0.02 ? 1 : 0));
  const struck = lightning(r.stage, r.move, beat.count);
  const flash = struck ? blow(beat.since, 0.12, 0.3) : 0;
  const wring = acting && !struck ? Math.min(1, beat.since * 12) * (0.75 + 0.25 * r.wave(2.6)) * (1 - beat.wind) : 0;
  const gather = charged ? 0 : beat.wind;
  const wide = 1 + 0.14 * wring - 0.06 * gather;
  r.grow('crown', wide, 1 + 0.5 * gather - 0.6 * wring + 0.03 * r.wave(0.3), wide);
  r.grow('bolt', 1, 1 + 0.4 * flash - (charged ? 0.55 * beat.wind : 0));
  r.grow('tear', 1, 0.8 + 0.4 * ((r.t % 2.4) / 2.4));
  if (wring > 0.3 && r.every(0.075)) {
    r.mote(null, [0, 18, 0], { color: rain, size: 1, len: 4, life: 0.4, v: [0, -3, 0], spread: 9 });
  }
  if (!acting && r.every(2.4)) {
    r.mote('tear', [0, -11, 0], { color: foam, size: 2, life: 0.7, falls: true });
  }
};

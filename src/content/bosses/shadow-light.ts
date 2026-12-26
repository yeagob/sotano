import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { pal } from '../palette';
import { memory, toward } from '../../render/ease';
import { shadowTell } from './shadow-tell';
import { blow } from './strike-beat';
import { box } from './resistance-light';

const ink = pal('ink.void');
const cloth = pal('cold.deep');
const edge = pal('cold.rim');
const pale = pal('cold.body');
const cast = pal('cold.dim');

export const shadowLight: ModelPart[] = [
  box([0, 14.5, 0], [8, 11, 5], cloth, { name: 'body' }),
  box([0, 9.5, 0], [9, 1.5, 6], edge),
  box([0, 19.25, 0], [12, 2, 4], edge),
  box([0, 24.5, -0.5], [9, 10, 8], cloth, { joint: 'hood' }),
  box([0, 29, 3.5], [10.5, 2, 2], edge, { joint: 'hood' }),
  box([-4.25, 24.5, 3.5], [1.5, 8, 1.5], edge, { joint: 'hood' }),
  box([4.25, 24.5, 3.5], [1.5, 8, 1.5], edge, { joint: 'hood' }),
  box([0, 24, 3.5], [7.5, 8, 1], ink, { inlay: true, joint: 'hood' }),

  box([-2, 5.375, 0], [3, 10.25, 4], ink, { name: 'legL' }),
  box([2, 5.375, 0], [3, 10.25, 4], ink, { name: 'legR' }),
  box([-5.75, 14.5, 0], [2.5, 10, 3.5], cloth, { name: 'armL' }),
  box([5.75, 14.5, 0], [2.5, 10, 3.5], cloth, { name: 'armR' }),
  box([0, -5.5, 0], [3, 3, 4], pale, { parent: 'armL' }),
  box([0, -5.5, 0], [3, 3, 4], pale, { parent: 'armR' }),

  box([0, 14, 2.5], [5, 5, 1], ink, { inlay: true }),
  box([0, 13.5, 3], [4, 1, 1], pal('cold.dim'), { glow: true, name: 'tell' }),

  box([2, 0.375, -4.5], [9, 0.75, 12], cast, { rot: [0, -0.4, 0], joint: 'cast' }),
  box([5.5, 0.625, -12.5], [6, 0.75, 6], cast, { rot: [0, -0.4, 0], joint: 'cast' }),
];

export const shadowJoints = {
  cast: [0, 0.4 * TX, 0],
  hood: [0, 20 * TX, 0],
} as const;

const mirror = memory({ reach: 0, swing: 0, bow: 0, look: 0, shots: -1, strokes: 0, rings: 0, bombs: 0, missiles: 0,
  shot: 9, stroke: 9, ring: 9, bomb: 9, missile: 9 });
const AIM = 0.2;

export const shadowMotion: Motion = r => {
  const m = mirror(r), tell = shadowTell(r.seed), first = m.shots < 0;
  for (const [count, clock] of [['shots', 'shot'], ['strokes', 'stroke'], ['rings', 'ring'], ['bombs', 'bomb'], ['missiles', 'missile']] as const) {
    m[clock] = !first && tell[count] !== m[count] ? 0 : m[clock] + r.dt;
    m[count] = tell[count];
  }
  const slips = r.pulse > 0.05, yields = r.stage === 2 && r.speed < 1.2 && !slips && tell.ready > 1;
  const winding = m.stroke < tell.lead, cuts = m.stroke >= tell.lead && m.stroke < tell.lead + 0.35;
  const aim = Math.min(1, Math.max(0, 1 - tell.ready / AIM)), kick = blow(m.shot, 0.04, 0.16);
  const reach = cuts ? 1.7 : winding ? 0.2 : slips ? 1 : Math.min(0.45, r.speed * 0.08);
  const swing = winding || cuts ? Math.PI - 0.4 : slips ? 2.5 : 0;
  m.reach = toward(m.reach, reach, cuts || slips ? 26 : 5, r.dt);
  m.swing = toward(m.swing, swing, slips ? 14 : winding ? 9 : cuts ? 20 : 3.5, r.dt);
  m.bow = toward(m.bow, m.bomb < 0.5 ? 0.45 : m.missile < 0.6 ? -0.45 : winding ? -0.28 : cuts ? 0.35 : yields ? 0.32 : 0, 13, r.dt);
  m.look = toward(m.look, slips ? 0.75 : 0, slips ? 18 : 5, r.dt);
  const spin = m.ring < 0.4 ? Math.PI * 2 * (m.ring / 0.4) : 0;
  r.turn('cast', 0, m.swing + spin + 0.05 * r.wave(0.2), 0);
  r.grow('cast', 1 + 0.15 * m.reach, 1, 1 + 0.55 * m.reach - 0.3 * aim * (1 - kick) + 0.6 * kick);
  r.turn('hood', m.bow - 0.24 * aim * (1 - kick) + 0.3 * kick, m.look, 0);
  if (m.reach > 0.3 && r.every(0.16)) {
    r.mote('cast', [4, 1, -13], { color: cast, size: 1.6, life: 0.9, v: [0, 0.45, 0], spread: 2.5, drift: 0.08 });
  }
};

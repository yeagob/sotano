import { TX, type ModelPart } from '../../enemies/types';
import { memory, toward } from '../../render/ease';
import type { Motion } from '../../render/rig';
import { pal } from '../palette';
import { beat } from './beat';
import { box } from './resistance-light';

const shade = pal('mat.oldbark.dark');
const earth = pal('mat.oldbark.base');
const worn = pal('mat.oldbark.hi');
const moss = pal('mat.leaf.base');
const tuft = pal('mat.leaf.hi');
const root = pal('mat.rootbark.dark');
const socket = pal('ink.void');

export const inertiaLight: ModelPart[] = [
  box([0, 14, 0], [20, 19, 20], earth, { name: 'body' }),
  box([0, 13, 0], [24, 12.5, 14], shade),
  box([0, 13.5, 0], [17, 15, 24], worn),
  box([0, 2.75, 0], [17, 4.5, 17], shade),

  box([1, 25, -1], [19, 4, 17], moss, { joint: 'cap' }),
  box([3, 27.5, -2], [12, 3, 11], tuft, { joint: 'cap' }),
  box([9, 21, -3], [7, 7, 11], moss),
  box([11, 15, -4.5], [4, 7, 6], tuft),
  box([-7.5, 22, 7.5], [6, 5, 6], moss),

  box([-4.5, 15, 11.5], [6, 4, 2], socket, { inlay: true }),
  box([4.5, 15.5, 11.5], [6, 4, 2], socket, { inlay: true }),
  box([-4.5, 14, 12.5], [4, 1, 1], pal('cold.dim'), { glow: true, name: 'tell' }),
  box([4.5, 15, 12.5], [4, 1, 1], pal('cold.dim'), { glow: true, name: 'tell' }),
  box([-4.5, 16.5, 12], [7, 3, 4], moss, { joint: 'brow' }),
  box([4.5, 18, 12], [7, 3, 4], tuft, { joint: 'brow' }),
  box([1, 9.5, 11.5], [6, 1, 2], socket),

  box([-9, 3, 8], [4, 6, 7], root),
  box([10, 2, 5], [6, 4, 4], root),
  box([-10.5, 2, -5], [6, 4, 4], root),

  box([-6.5, 29.5, 0.5], [2, 8, 2], root, { joint: 'sprout' }),
  box([-9, 32, 0.5], [6, 2, 4], pal('mat.youngleaf.base'), { joint: 'sprout' }),
  box([-4.5, 33.5, 0.5], [5, 2, 3], pal('mat.youngleaf.hi'), { joint: 'sprout' }),
  box([-12, 15.5, 2], [5, 1.5, 6], pal('bone.faded')),
];

export const inertiaJoints = {
  cap: [1 * TX, 23 * TX, -1 * TX],
  brow: [0, 17 * TX, 12 * TX],
  sprout: [-6.5 * TX, 26 * TX, 0.5 * TX],
} as const;

const face = memory({ awake: 0 });
const leaf = pal('mat.youngleaf.hi');

export const inertiaMotion: Motion = r => {
  const b = beat(r);
  const gathers = r.stage === 2 && r.state === 'act' && r.act < 1.6 && (r.move === 0 && r.act < 1.4 || r.move === 1);
  const braces = !gathers && r.speed < 1 && r.pulse > 0.2;
  const push = Math.min(11, r.speed);
  if (r.dt) b.pace -= (push - b.pushed) * 1.1;
  b.pushed = push;
  const lag = b.spring(r, gathers ? 0.5 : braces ? -0.95 * r.pulse : 0, 75, 4.5, 1.15);
  const own = face(r);
  own.awake = toward(own.awake, r.pulse > 0.15 ? Math.min(1, r.pulse * 1.4) : 0, 11, r.dt);
  const breath = r.wave(0.18);
  const shiver = gathers ? 0.09 * r.wave(8) : 0;
  r.shift('brow', 0, 2.6 * own.awake, 0);
  r.shift('cap', 0, 0.55 * Math.min(1, Math.abs(lag) / 0.08), 5.5 * lag);
  r.turn('cap', 0.3 * lag, 0, 0);
  r.grow('cap', 1, 1 + 0.05 * breath + (gathers ? 0.12 * r.pulse : 0), 1);
  r.shift('sprout', 0, 0.2 * breath, 5.5 * lag);
  r.turn('sprout', 0.85 * lag, 0, 0.05 * breath + shiver);

  const lurch = b.struck(r);
  if (lurch || r.every(3.4)) for (let i = 0; i < (lurch ? 3 : 1); i++) {
    r.mote('sprout', [i % 2 ? 2 : -2.5, 6.5, 1], {
      color: leaf, size: 1.4, len: 2.8, life: 1.4, v: [i % 2 ? 0.35 : -0.35, lurch ? 0.3 : -0.45, 0.3], spread: 1, drift: lurch ? 0.45 : 0.1,
    });
  }
};

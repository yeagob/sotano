import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { pal } from '../palette';
import { beat, ramp } from './beat';
import { box } from './resistance-light';

const shade = pal('mat.slate.dark');
const slate = pal('mat.slate.base');
const edge = pal('mat.slate.hi');
const cut = pal('mat.slate.outline');
const wood = pal('mat.crate.hi');
const chalk = pal('bone.paper');
const socket = pal('ink.void');
const light = pal('cold.white');

export const oldRuleLight: ModelPart[] = [
  box([0, 2, 0], [25, 4, 15], shade),
  box([0, 5, 0], [22, 4, 12], edge),
  box([0, 20, 0], [17, 30, 7], slate, { name: 'body' }),
  box([-1.5, 38, 0], [13, 7, 8], slate),
  box([-1.5, 43, 0], [10, 5, 7], edge),
  box([-9, 21.5, 0], [3, 31, 9], shade),
  box([9, 17.5, 0], [3, 23, 9], shade),

  box([-0.5, 34, 4], [15.5, 3, 5], shade),
  box([-4.5, 30, 3.5], [6, 4, 2], socket, { inlay: true }),
  box([4, 30, 3.5], [5, 4, 2], socket, { inlay: true }),
  box([-4, 30, 4.5], [2, 2, 1], light, { glow: true, name: 'tell' }),
  box([4, 30, 4.5], [2, 2, 1], light, { glow: true, name: 'tell' }),
  box([0, 23.5, 3.5], [11, 2, 1.5], socket, { inlay: true }),

  box([2, 19, 3.5], [9, 1, 1], cut),
  box([2, 16, 3.5], [9, 1, 1], cut),
  box([3.5, 13, 3.5], [6, 1, 1], cut),
  box([-5, 17.5, 3.5], [3, 3, 1.5], chalk),
  box([-5, 14.5, 3.5], [1, 4, 1], chalk),
  box([-5, 14.75, 3.5], [5, 1, 2], chalk, { rot: [0, 0, 0.5] }),
  box([-6, 11.5, 3.5], [1, 4, 1.5], chalk, { rot: [0, 0, -0.5] }),
  box([-4, 11.5, 3.5], [1, 4, 2], chalk, { rot: [0, 0, 0.5] }),

  box([11.5, 21, 5], [4, 36, 1.5], wood, { rot: [0, 0, 0.06], joint: 'ruler' }),
  box([10.5, 35, 5.5], [2, 1, 1.5], cut, { rot: [0, 0, 0.06], joint: 'ruler' }),
  box([10.75, 30, 5.5], [2, 1, 1.5], cut, { rot: [0, 0, 0.06], joint: 'ruler' }),
  box([11, 25, 5.5], [2, 1, 1.5], cut, { rot: [0, 0, 0.06], joint: 'ruler' }),
];

export const oldRuleJoints = { ruler: [12.4 * TX, 5 * TX, 5 * TX] } as const;

const flat = 1.69;

export const oldRuleMotion: Motion = r => {
  const b = beat(r), t = b.since;
  let lift = 0, knock = false;
  if (r.state === 'aim') b.ease(r, -0.3 * r.pulse, 14);
  else if (r.state === 'run') b.ease(r, 1.35, 16);
  else if (r.state === 'stun') {
    b.ease(r, b.held < 0.55 ? flat : 0, b.held < 0.55 ? 34 : 6);
    knock = b.entered;
  } else if (t < 2 && b.stage === 0) {
    b.at = 0;
    lift = 7 * ramp(t, 0, 0.5) * (1 - ramp(t, 0.68, 0.8) ** 2) + 1.2 * Math.sin(Math.PI * ramp(t, 0.8, 0.98));
    knock = b.passed(r, 0.8);
  } else if (t < 2) {
    const raise = ramp(t, 0, 0.6), fall = Math.max(0, Math.min(1, (t - 0.78) / 0.22)) ** 2;
    const bounce = Math.sin(Math.PI * ramp(t, 1, 1.18)) * 0.09;
    b.at = (-0.3 * raise + (flat + 0.3) * fall - bounce) * (1 - ramp(t, 1.3, 1.95));
    lift = 9 * raise * (1 - fall);
    knock = b.passed(r, 1);
  } else b.ease(r, 0, 6);
  r.turn('ruler', b.at, 0, -0.06 * Math.min(1, Math.abs(b.at) * 4));
  r.shift('ruler', 0, lift, 0);
  if (!knock) return;
  const rap = b.stage === 0 && r.state === 'move';
  for (let i = 0; i < 5; i++) {
    r.mote(null, rap ? [12.5, 4.5, 6] : [12.5, 1.5, 36 - i * 4], {
      color: chalk, size: 1.6, life: 0.7, v: [(i % 2 ? 0.7 : -0.7), 1.3, 0.3], spread: 1.5, drift: 0.3, falls: true,
    });
  }
};

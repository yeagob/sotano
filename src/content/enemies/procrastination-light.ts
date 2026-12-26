import { TX, type ModelPart } from '../../enemies/types';
import { memory, toward } from '../../render/ease';
import type { Motion } from '../../render/rig';
import { pal } from '../palette';

type Triple = ModelPart['size'];
function box(pos: Triple, size: Triple, color: number, extra: Partial<ModelPart> = {}): ModelPart {
  return {
    pos: [pos[0] * TX, pos[1] * TX, pos[2] * TX],
    size: [size[0] * TX, size[1] * TX, size[2] * TX],
    color, ...extra,
  };
}

const husk = pal('husk.doubt.hi');
const lid = pal('mat.darkbrick.dark');
const wine = pal('mat.darkbrick.hi');
const mustard = pal('brass.hi');
const brass = pal('brass.base');
const cord = pal('paper.base');
const pillow = pal('paper.hi');

function eye(pos: Triple, height: number): ModelPart {
  return { ...box(pos, [2, height, 0.5], pal('cold.white')), name: 'tell', glow: true };
}

export const procrastinationLight: ModelPart[] = [
  box([0, 3, 0], [12, 6, 8.5], husk),
  box([0, 6.5, 0], [13, 1.5, 9.5], lid),
  box([0.5, 3.5, 4], [9, 4, 1.5], pal('ink.void'), { inlay: true }),
  eye([-1.75, 3, 4.75], 1.5), eye([2.5, 2.75, 4.75], 1),
  box([0.5, 4.5, 4.5], [9.5, 2, 1.5], lid, { rot: [0, 0, -0.05], joint: 'eyelid' }),
  box([-1.5, 9.5, -0.5], [9, 5, 7], wine, { rot: [0, 0, 0.07], joint: 'pile' }),
  box([-2.5, 9.5, -0.5], [1.5, 6, 7.5], cord, { rot: [0, 0, 0.07], joint: 'pile' }),
  box([4.5, 9, 0.5], [3.5, 3.5, 4.5], mustard, { rot: [0, 0, -0.15], joint: 'pile' }),
  box([1, 14, 0.5], [8.5, 4.5, 6.5], wine, { rot: [0, 0, -0.1], joint: 'pile' }),
  box([2.5, 14, 0.5], [1.5, 5.5, 7], cord, { rot: [0, 0, -0.1], joint: 'pile' }),
  box([-4.5, 13.5, 0.5], [3.5, 3.5, 4], mustard, { rot: [0, 0, 0.2], joint: 'pile' }),
  box([-6, 2.5, 5], [5, 3, 4], pillow, { rot: [0, 0, 0.15] }),
  box([-6.5, 4, 3.5], [2.5, 1.5, 6], husk, { rot: [0, 0.15, 0] }),
];

export const excuseLight: ModelPart[] = [
  box([0, 3, 0], [9, 6, 7], wine),
  box([3, 3.5, 0], [1.5, 6.5, 7.5], cord),
  box([-1, 3.5, 3], [6.5, 4, 1.5], pal('ink.void'), { inlay: true }),
  eye([-2.5, 3.5, 3.75], 2), eye([0.5, 3.25, 3.75], 1.5),
  box([-1, 5, 3.5], [7, 1.5, 1.5], lid, { rot: [0, 0, 0.06] }),
  box([-2, 7.5, 0.5], [3.5, 3.5, 4], mustard, { rot: [0, 0, 0.15], joint: 'pile' }),
  box([2, 7.5, 0], [3.5, 3.5, 4.5], mustard, { rot: [0, 0, -0.12], joint: 'pile' }),
  box([-0.5, 10, -0.5], [9.5, 1.5, 7.5], lid, { rot: [0, 0, 0.14], joint: 'pile' }),
  box([4.75, 3, 1.5], [0.5, 3, 2], pillow, { rot: [0.2, 0, 0] }),
];

export const lesserExcuseLight: ModelPart[] = [
  box([0, 4, 0], [6.5, 4, 6], mustard),
  box([0, 2, 0], [7, 1, 6.5], cord),
  box([0, 4, 2.5], [6, 3, 1.5], pal('ink.void'), { inlay: true }),
  eye([-1.5, 4, 3.25], 2), eye([1.5, 4.25, 3.25], 2),
  box([0, 6, 0.5], [4.5, 1.5, 4], pal('captive.ember')),
  box([0, 7.5, -3], [7, 1, 6], brass, { rot: [0.7, 0, 0], joint: 'pile' }),
  box([1.5, 7.5, 0.5], [2.5, 3, 0.5], pillow, { rot: [0, 0, -0.2], joint: 'pile' }),
  box([-2, 1.5, 0], [2, 2.5, 1.5], brass, { name: 'legL' }),
  box([2, 1.5, 0], [2, 2.5, 1.5], brass, { name: 'legR' }),
];

export const procrastinationJoints = {
  'procrastination': { pile: [0, 7.25 * TX, 0], eyelid: [0.5 * TX, 4.5 * TX, 4.5 * TX] },
  'procrastination-b': { pile: [0, 6 * TX, 0] },
  'procrastination-c': { pile: [0, 5.75 * TX, -1 * TX] },
} as const;

const laziness = memory({ lean: 0, sag: 0, tall: 1, lids: 0, last: 0, running: false });

const putOff = (heave: number, rock: number): Motion => r => {
  const m = laziness(r);
  if (m.last > 0.85 && r.pulse < 0.6 && r.pulse > 0.2) m.running = true;
  if (r.pulse < 0.2 || r.pulse > 0.6) m.running = false;
  m.last = r.pulse;
  const effort = m.running ? 0 : r.pulse, asleep = r.pulse < 0.2 && r.speed < 0.2 ? 1 : 0;
  m.lean = toward(m.lean, m.running ? -0.34 : 0.16 * asleep + heave * effort, m.running ? 16 : 11, r.dt);
  m.sag = toward(m.sag, 0.16 * asleep, 6, r.dt);
  m.tall = toward(m.tall, 1 + 0.18 * effort - 0.08 * asleep, 14, r.dt);
  m.lids = toward(m.lids, asleep ? -1.1 : 1.2 * Math.max(effort, m.running ? 1 : 0), asleep ? 5 : 16, r.dt);
  r.turn('pile', m.lean, 0, m.sag + rock * effort * r.wave(2.6));
  r.grow('pile', 1, m.tall, 1);
  r.shift('eyelid', 0, m.lids, 0);
};

export const procrastinationMotion = putOff(-0.06, 0.24);
export const lesserExcuseMotion = putOff(0.55, 0);

export const procrastinationSnore: Motion = r => {
  procrastinationMotion(r);
  if (r.pulse < 0.2 && r.speed < 0.2 && r.every(0.7)) {
    r.mote(null, [5, 7, 5.5], { color: cord, size: 0.9, life: 1.1, v: [0.16, 0.5, 0], drift: 0.05 });
  }
};

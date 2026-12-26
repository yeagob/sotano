import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { pal } from '../palette';
import { beat, ramp } from './beat';
import { box } from './resistance-light';

const mire = pal('mat.loam.outline');
const mud = pal('mat.loam.dark');
const hide = pal('mat.loam.base');
const shell = pal('mat.deepstone.base');
const plate = pal('mat.deepstone.hi');
const bone = pal('bone.dim');
const socket = pal('ink.void');
const light = pal('cold.white');

function mark(z: number): ModelPart {
  return box([13.5, 9, z], [1, 4, 1], bone);
}

export const grudgeLight: ModelPart[] = [
  box([0, 4, -1], [31, 7, 16], mud, { name: 'body' }),
  box([0, 1, 0], [36, 2, 21], mire),
  box([0, 8.5, -1.5], [27, 6, 14], shell),
  box([-2, 12, -2.5], [19, 4, 10], plate),
  box([-10, 12, -2], [4, 6, 4], plate, { rot: [0, 0, 0.5] }),
  box([-4, 14.5, -2.5], [4, 5, 4], shell, { rot: [0, 0, 0.35] }),

  box([0, 6, 8], [18, 9, 7], hide),
  box([0, 2.75, 9.25], [17, 4, 9], mud),
  box([-5, 7, 11.5], [6, 4, 2], socket, { inlay: true }),
  box([5, 7, 11.5], [6, 4, 2], socket, { inlay: true }),
  box([-4.5, 6.5, 12.5], [2, 2, 1], light, { glow: true, name: 'tell' }),
  box([4.5, 6.5, 12.5], [2, 2, 1], light, { glow: true, name: 'tell' }),
  box([-5, 9.5, 12], [8.5, 3, 4], hide, { rot: [0, 0, -0.3] }),
  box([5, 9.5, 12], [8.5, 3, 4], hide, { rot: [0, 0, 0.3] }),
  box([-7.25, 4.5, 13.5], [2, 4, 2], bone),
  box([7.25, 4, 13.5], [2, 3, 2], bone),

  mark(-6.5), mark(-4), mark(-1.5), mark(1),
  box([13.75, 9, -2.75], [1, 1, 10], bone, { rot: [0.35, 0, 0] }),

  box([6, 15, -3], [2, 10, 1], pal('iron.hi'), { rot: [0, 0, -0.35], joint: 'sword' }),
  box([7.75, 19.75, -3], [6, 1.5, 2], pal('brass.base'), { rot: [0, 0, -0.35], joint: 'sword' }),
  box([8.5, 22, -3], [1.5, 4, 1.5], pal('mat.crate.dark'), { rot: [0, 0, -0.35], joint: 'sword' }),
  box([2.5, 16, -5], [1, 8, 1], pal('mat.crate.base'), { rot: [-0.45, 0, 0.2], joint: 'arrow' }),
  box([1.75, 19, -6.5], [3, 3.5, 2], pal('paper.base'), { rot: [-0.45, 0, 0.2], joint: 'arrow' }),
];

export const grudgeJoints = {
  sword: [5.3 * TX, 13 * TX, -3 * TX],
  arrow: [3 * TX, 13.75 * TX, -4 * TX],
} as const;

const clod = pal('mat.loam.hi');
const spines = [
  { joint: 'sword', axis: [0.343, 0.939, 0], from: [5.3, 14.5, -3], late: 0, loose: 2.4, hertz: 13 },
  { joint: 'arrow', axis: [-0.199, 0.882, -0.426], from: [2.8, 14.5, -4.3], late: 0.1, loose: 1.1, hertz: 17 },
] as const;

export const grudgeMotion: Motion = r => {
  const b = beat(r), charging = r.state !== 'move';
  const anger = charging ? r.state === 'run' ? 0.7 : r.pulse : Math.min(1, r.pulse * 2) ** 3;
  b.ease(r, r.state === 'aim' ? 0.55 * r.pulse : r.state === 'run' ? 0.65 : 0, 12);
  for (const { joint, axis, from, late, loose, hertz } of spines) {
    const t = b.since - late;
    const spill = (n: number) => {
      for (let i = 0; i < n; i++) r.mote(null, [...from], {
        color: clod, size: 1.8, life: 0.8, v: [axis[0] * 2, 3, axis[2] * 2], spread: 1, drift: 0.6, falls: true,
      });
    };
    let out = loose * anger, size = 1, rock = 0.1 * anger * r.wave(hertz);
    if (r.state === 'stun') rock = 0.4 * Math.exp(-3 * b.held) * Math.cos(b.held * 22);
    else if (!charging && b.stage === 1 && t < 2) {
      if (t < 0) out = loose;
      else if (t < 1.4) {
        out = loose + 40 * Math.min(1, t / 0.24);
        size = 1 - ramp(t, 0.16, 0.26);
      } else {
        const fall = Math.min(1, (t - 1.4) / 0.16);
        out = Math.max(out, 30 * (1 - fall * fall));
        size = ramp(t, 1.4, 1.46);
        if (fall === 1) rock += 0.28 * Math.exp(-7 * (t - 1.56)) * Math.cos((t - 1.56) * 34);
      }
      if (b.passed(r, late)) spill(2);
      if (b.passed(r, 1.56 + late)) spill(2);
    } else if (!charging && b.stage === 0 && t < 2) {
      const pop = Math.max(0, t - 0.9);
      const pry = t < 0.9 ? ramp(t, 0, 0.8) : 0;
      out = t < 0.9 ? loose * pry : out - 1.2 * Math.exp(-3 * pop);
      rock += 0.26 * pry * r.wave(hertz * 0.6);
      if (t >= 0.9) rock += 0.3 * Math.exp(-4 * pop) * Math.sin(pop * 30);
      if (b.passed(r, 0.9 + late)) spill(2);
    }
    r.turn(joint, b.at, 0, rock);
    r.shift(joint, axis[0] * out, axis[1] * out, axis[2] * out);
    r.grow(joint, Math.max(0.001, size));
    if (anger > 0.6 && joint === 'sword' && r.every(0.5)) spill(1);
  }
};

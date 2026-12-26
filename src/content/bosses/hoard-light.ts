import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { pal } from '../palette';
import { beat } from './beat';
import { box } from './resistance-light';

const shale = pal('mat.deepstone.hi');
const shadow = pal('husk.doubt.dark');
const slate = pal('cold.deep');
const binding = pal('cold.rim');
const oak = pal('mat.crate.base');
const plank = pal('mat.crate.hi');
const bundle = pal('el.water.body');

// Two crates jammed into opposite corners. The braces and hoops share the
// tilt of their loads. All of the cargo swells with the same rigid pile.
function crate(side: -1 | 1, y: number, angle: number): ModelPart[] {
  const x = side * 9, z = -side * 7;
  const rot: ModelPart['rot'] = [0, 0, angle];
  return [
    box([x, y, z], [11, 10, 10], oak, { rot }),
    ...[-3.5, 3.5].map(d =>
      box([x + d * Math.cos(angle), y + d * Math.sin(angle), z], [1.5, 11, 11], binding, { rot })),
    box([x, y, z - side * 5.5], [10, 2, 1.5], plank, { rot: [0, 0, angle + 0.72] }),
  ];
}

/** 01L, in texels, +Z forward. It has saved so much that only its eyes
 * can peer out through the slit between two layers of freight. */
export const hoardLight: ModelPart[] = [
  box([0, 10, 0], [18, 18, 14], shadow, { name: 'body' }),
  box([0, 2, 0], [25, 4, 21], shale),
  box([0, 15, 0], [20, 2, 18], bundle),
  box([0, 15, 9], [4.5, 4.5, 2], binding, { rot: [0, 0, Math.PI / 4] }),
  box([0, 15, 10], [2.5, 2.5, 1], slate, { rot: [0, 0, Math.PI / 4] }),
  ...crate(-1, 8, 0.17).map(p => ({ ...p, joint: 'crate' })), ...crate(1, 11, -0.25),

  // A roll tied twice, wedged under a leaning stone on the right.
  box([8, 7, 7], [13, 9, 11], bundle, { joint: 'roll' }),
  box([5, 7, 7], [2, 10, 12], binding, { joint: 'roll' }),
  box([11, 7, 7], [2, 10, 12], binding, { joint: 'roll' }),
  box([10.5, 16.25, 3], [9, 8, 9], shale, { rot: [0, 0.2, -0.21] }),
  box([-9, 10, -7], [10, 13, 10], shale, { rot: [-0.18, -0.25, 0.13] }),
  box([-9, 18, 2], [8, 10, 11], bundle, { rot: [0, 0, 0.42] }),
  box([-9, 18, 2], [9, 2, 12], binding, { rot: [0, 0, 0.42] }),

  // Mask ends at z=9. The socket spans 8..10, each core 9.5..10.5.
  box([0, 21, 2], [15, 9, 14], slate),
  box([0, 21, 9], [13, 5, 2], pal('ink.void'), { inlay: true }),
  box([-3, 21, 10], [2, 2, 1], pal('cold.white'), { glow: true, name: 'core' }),
  box([3, 21, 10], [2, 2, 1], pal('cold.white'), { glow: true, name: 'core' }),

  // The weight overhead leaves a level seat for the tier marks.
  box([0, 25, 2], [18, 3, 17], pal('mat.stone.base'), { rot: [0, 0, 0.085], joint: 'load' }),
  box([0, 28, -1], [13, 6, 12], bundle, { joint: 'load' }),
  box([0, 28, -1], [2, 7, 13], binding, { joint: 'load' }),
  box([-3.5, 19.5, -7], [10, 9, 9], pal('mat.stone.base'), { rot: [-0.14, 0.13, 0.32] }),
];

export const hoardJoints = {
  crate: [-9 * TX, 4 * TX, 7 * TX],
  roll: [8 * TX, 3 * TX, 7 * TX],
  load: [0, 24 * TX, 0],
} as const;

const splinter = pal('mat.crate.hi');

export const hoardMotion: Motion = r => {
  const b = beat(r), acting = r.state === 'act';
  const hauls = acting && r.stage === 1 && (r.move === 0 && r.act < 1.6 || r.move === 1);
  const volley = acting && r.stage === 2 && r.move === 2 ? 0.4 : acting && r.stage === 1 && r.move === 2 ? 0.2 : 0;
  const again = volley > 0 && Math.floor(r.act / volley) !== Math.floor((r.act - r.dt) / volley);
  const lets = acting && r.stage === 1 && r.move === 0 && r.act >= 1.6 && r.act - r.dt < 1.6;
  const spills = b.struck(r) && !hauls || lets;
  if (spills) b.pace = 18;
  else if (again) b.pace = 9;
  const grip = hauls ? 1 + 0.12 * r.wave(9) : r.pulse > 0.15 ? r.pulse : 0;
  const open = b.spring(r, -grip, 130, 9, 1.15);
  const out = Math.max(0, open), hug = Math.max(0, -open);

  const rattle = 0.09 * hug * r.wave(9);
  r.shift('crate', 3 * hug - 4 * out, 2 * out, 2.5 * out);
  r.turn('crate', 0, 0, 0.35 * out - 0.16 * hug + rattle);
  r.shift('roll', 4 * out - 3 * hug, 1.2 * out, 2 * out + 2.2 * hug);
  r.turn('roll', 0, 0.12 * out, -0.2 * out + 0.16 * hug - rattle);
  r.shift('load', 0, 5 * out - 0.3 * hug, 0);
  r.turn('load', -0.12 * out, 0, 0.22 * out + 0.4 * rattle + 0.035 * r.wave(1.1) * Math.min(1, r.speed));

  if (spills) for (let i = 0; i < 4; i++) r.mote(null, [i % 2 ? 9 : -9, 18, 9], {
    color: splinter, size: 1, len: 3.5, life: 0.9, v: [i % 2 ? 1.6 : -1.6, 3.4, 0.8], spread: 2, drift: 0.7, falls: true,
  });
  else if (hauls && r.every(0.16)) {
    const side = Math.floor(r.t / 0.16) % 2 ? 1 : -1;
    r.mote(null, [side * 34, 5, 12], { color: splinter, size: 1, len: 3.5, life: 0.5, v: [-side * 2.9, 0.4, -0.3], spread: 3 });
  }
};

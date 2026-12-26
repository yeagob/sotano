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

const paper = pal('paper.base'), edge = pal('paper.dark'), chalk = pal('paper.hi');
const binding = pal('cold.deep');
const ink = pal('ink.line'), steel = pal('cold.dim');
const tell = { name: 'tell', glow: true };
const slant: Triple = [0, 0, -0.5];

// The Lectern. Units in texels, +Z faces the player. Keep the standing desk rigid
// through the orbit, wind-up and recoil so the pen never slides across the mask.
export const criticLight: ModelPart[] = [
  box([0, 1, 0], [10, 2, 7], binding),
  box([0, 2.5, 0], [7, 1.5, 5.5], paper),
  box([0, 8.5, 0], [4, 12, 4], paper),
  box([0, 8.5, 2], [1.5, 11, 1], binding),
  box([0, 14, 0], [7, 2, 6], steel),

  // Overlapping folios alternate their binding edge. Only yaw the pages so
  // their cut edges stay parallel and there are no cracks through the stack.
  box([-1, 16, 0], [10, 2.5, 7], paper, { rot: [0, -0.10, 0] }),
  box([0.5, 18, 0], [11, 2.5, 7.5], edge, { rot: [0, 0.13, 0] }),
  box([-1, 20, 0], [10.5, 2.5, 7], chalk, { rot: [0, -0.06, 0] }),
  box([0.5, 22, 0], [10, 2.5, 7.5], paper, { rot: [0, 0.08, 0] }),

  box([-3, 20, 3.5], [4, 0.5, 1], ink, { rot: [0, -0.06, 0] }),
  box([-2, 16, 3.5], [2, 0.5, 1], ink, { rot: [0, -0.10, 0] }),

  // The sleeve steps in half a texel on both sides. Its rear sits inside
  // the paper at z=2.5. The eyes straddle z=3.5 by a quarter texel each way.
  box([0, 26, 0], [10, 6.5, 6], chalk),
  box([0, 26, 3], [9, 5, 1], pal('ink.void'), { inlay: true }),
  box([-2, 26, 3.5], [2, 2, 0.5], pal('cold.white'), tell),
  box([2, 26, 3.5], [2, 2, 0.5], pal('cold.white'), tell),
  box([-2.5, 28.5, 3.5], [4.5, 1.5, 1.5], steel, { rot: [0, 0, -0.19] }),
  box([2.5, 28.5, 3.5], [4.5, 1.5, 1.5], steel, { rot: [0, 0, 0.19] }),
  box([0, 30, 0], [11, 2, 7], binding, { name: 'head' }),

  // The verdict on its own back. Sink both strokes into the paper, but
  // step one forward at the crossing to give the ink a single visible face.
  box([0, 26, -3], [1, 6, 0.5], ink, { rot: [0, 0, 0.76] }),
  box([0, 26, -3], [1, 6, 1.5], ink, { rot: [0, 0, -0.76] }),

  // The vane braces the shaft against the page edges. The nib shares the
  // shaft angle and lights with the eyes, with a separate halo at the tip.
  box([4.5, 17.5, 5], [1.5, 11, 1], ink, { name: 'point', rot: slant, joint: 'quill' }),
  box([2, 13, 5], [2, 2, 1.5], pal('cold.white'), { ...tell, eye: false, rot: slant, joint: 'quill' }),
  box([6, 20.5, 4], [4, 6.5, 2.5], steel, { rot: slant, joint: 'quill' }),
  box([8, 23, 5], [2, 6, 2], pal('cold.body'), { rot: [0, 0, -0.61], joint: 'quill' }),
];

export const criticJoints = { quill: [7 * TX, 22 * TX, 4.5 * TX] } as const;

const temper = memory({ swing: 0, out: 0, last: 0, since: 9 });

export const criticMotion: Motion = r => {
  const q = temper(r), struck = q.last > 0.8 && r.pulse < 0.15;
  q.since = struck ? 0 : q.since + r.dt;
  q.last = r.pulse;
  if (struck) {
    r.mote(null, [-1, 18, 5], { color: edge, size: 1.6, life: 1.3, v: [-0.35, -0.35, 0.3], drift: 0.1 });
  }
  const judging = r.pulse > 0.15, slashing = q.since < 0.35, noting = q.since < 1.8;
  const swing = judging ? 0.75 * r.pulse : slashing ? -0.75 : noting ? -0.16 + 0.12 * r.wave(3.2) : 0;
  q.swing = toward(q.swing, swing, slashing && !judging ? 34 : judging ? 18 : 10, r.dt);
  q.out = toward(q.out, judging ? r.pulse : 0, 14, r.dt);
  r.turn('quill', 0, 0, q.swing);
  r.shift('quill', -0.6 * q.out, 3 * q.out, 0);
};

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

const slab = pal('path.emotion.dark');
const deep = pal('path.emotion.shadow');
const course = pal('mat.ashlar.hi');
const grip = pal('cold.body');
const ajar: Triple = [-0.1, 0, -0.14];

function eye(x: number, y: number): ModelPart {
  return { ...box([x, y, 3.75], [2, 2, 0.5], pal('cold.white')), name: 'tell', glow: true };
}

export const avoidanceLight: ModelPart[] = [
  box([0, 3.5, -0.5], [11, 5, 7], deep, { name: 'body' }),
  box([0, 1.5, 0], [13, 3, 9], slab),
  box([-4, 1.5, 3], [4, 2, 4], course),
  box([5, 2, -1.5], [4, 2.5, 4], course),
  box([0, 5, 3], [10, 4, 1.5], pal('ink.void'), { inlay: true }),
  eye(0.25, 4.75), eye(3.25, 4.5),
  box([0, 8.5, 0], [14, 3, 10], slab, { rot: ajar, joint: 'lid' }),
  box([-1.5, 10.5, -0.5], [9, 2.5, 7], course, { rot: ajar, joint: 'lid' }),
  box([4.5, 9, -1], [4, 2.5, 5], deep, { rot: ajar, joint: 'lid' }),
  box([-2.5, 12, -1.5], [4, 1.5, 4], deep, { rot: ajar, joint: 'lid' }),
  box([-5, 8, 5], [1, 4, 2], grip, { joint: 'lid' }),
  box([-3.5, 7.5, 5], [1, 4.5, 2], grip, { joint: 'lid' }),
  box([-2, 8, 5], [1, 3.5, 2], grip, { joint: 'lid' }),
  box([6.5, 7, 3], [2, 3.5, 2], grip, { joint: 'lid' }),
];

export const avoidanceJoints = { lid: [0, 7 * TX, -4 * TX] } as const;

const nerve = memory({ lid: 0, hold: 0, was: '' });

export const avoidanceMotion: Motion = r => {
  const n = nerve(r), shot = r.state === 'peek' && n.was === 'aim';
  if (shot) {
    n.hold = 0.4;
    for (const x of [-6, 6]) {
      r.mote(null, [x, 6, 5], { color: course, size: 1, life: 0.6, v: [x * 0.12, 0.9, 0.5], drift: 0.15, falls: true });
    }
  }
  n.was = r.state;
  n.hold = Math.max(0, n.hold - r.dt);
  const hiding = r.state === 'emerge' || n.hold > 0 || (r.flash > 0 && r.state !== 'aim');
  if (r.state === 'aim') n.lid = toward(n.lid, -0.38 * r.pulse, 26, r.dt);
  else n.lid = toward(n.lid, hiding ? 0.13 : 0, hiding ? 32 : 3, r.dt);
  r.turn('lid', n.lid);
};

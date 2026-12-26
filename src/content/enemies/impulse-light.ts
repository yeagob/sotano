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

const works = pal('mat.wetbrick.dark');
const skin = pal('mat.wetbrick.base');
const flank = pal('mat.wetbrick.hi');
const spark = pal('el.water.foam');

function side(sign: -1 | 1): ModelPart[] {
  return [
    box([sign * 4, 1, 1], [3.5, 2, 5.5], flank),
    box([sign * 3.5, 4, -0.5], [2, 6, 3], works, { rot: [0, 0, sign * 0.3], name: sign < 0 ? 'legL' : 'legR' }),
    box([sign * 4.5, 8.5, -3], [1.5, 2, 6], flank, { rot: [0.45, sign * -0.2, 0] }),
  ];
}

export const impulseLight: ModelPart[] = [
  box([0, 8, 0.5], [7.5, 5, 6], skin, { name: 'body' }),
  ...side(-1), ...side(1),
  box([0, 3.5, 0], [2.5, 5, 2.5], works, { joint: 'coil' }),
  box([0.5, 4.5, 0.5], [5, 1, 5.5], spark, { joint: 'coil' }),
  box([-0.5, 2.5, 0.5], [4.5, 1, 4.5], spark, { joint: 'coil' }),
  box([0, 8, 3.5], [6.5, 3.5, 1.5], pal('ink.void'), { inlay: true }),
  { ...box([-1.75, 8.25, 4.25], [2, 2, 0.5], pal('cold.white')), name: 'tell', glow: true },
  { ...box([1.75, 8, 4.25], [2, 2, 0.5], pal('cold.white')), name: 'tell', glow: true },
  box([0, 10.5, 2], [7, 1.5, 5], flank, { rot: [0.15, 0, 0] }),
  box([2.5, 12.5, 1], [2.5, 4, 2], spark, { rot: [-0.3, 0, 0.5], joint: 'bolt' }),
  box([3, 14, -1], [5, 1.5, 2.5], spark, { rot: [-0.3, 0, -0.2], joint: 'bolt' }),
  box([1.5, 16, -2], [2, 4, 1.5], spark, { rot: [-0.5, 0, 0.5], joint: 'bolt' }),
];

export const impulseJoints = { coil: [0, 6 * TX, 0], bolt: [2 * TX, 11 * TX, 1.5 * TX] } as const;

const itch = memory({ bend: 0, tall: 1, coil: 1, air: 0, land: 9, was: '' });

export const impulseMotion: Motion = r => {
  const m = itch(r), held = r.state === 'marked' || r.state === 'crouch', flying = r.state === 'air';
  if (flying && m.was !== 'air') {
    m.air = 0;
    for (const x of [-3, 3]) {
      r.mote(null, [x, 1, 0], { color: spark, size: 0.6, life: 0.4, v: [x * 0.3, -0.5, -0.4], drift: 0.2, len: 2.5 });
    }
  }
  if (!flying && m.was === 'air') m.land = 0;
  m.was = r.state;
  m.air += r.dt;
  m.land += r.dt;
  const landed = m.land < 0.7 ? 1 - m.land / 0.7 : 0;
  const bend = held ? -0.95 * r.pulse + 0.07 * r.pulse * r.wave(9) : flying ? 0.2 : 0.6 * landed * Math.cos(m.land * 18);
  m.bend = toward(m.bend, bend, 26, r.dt);
  m.tall = toward(m.tall, held ? 1 - 0.3 * r.pulse : flying ? 1.45 : 1, 20, r.dt);
  m.coil = toward(m.coil, flying && m.air < 0.42 ? 2.1 : 1, flying && m.air < 0.42 ? 30 : 12, r.dt);
  r.turn('bolt', m.bend);
  r.grow('bolt', 1, m.tall, 1);
  r.grow('coil', 1, m.coil, 1);
};

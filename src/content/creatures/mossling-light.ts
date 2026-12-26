import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { memory, toward } from '../../render/ease';
import { pal, type PalToken } from '../palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
function box(pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart {
  return { pos: blocks(pos), size: blocks(size), color: pal(token), ...extra };
}

function face(side: -1 | 1, open: number): ModelPart[] {
  return [
    box([side * 2, 3.5, 4.5], [2, 1.5, 1], 'ink.void', { glow: true }),
    box([side * 2, 3 + open / 2, 5], [1.5, open, 0.5], 'living.glow', { name: 'tell', glow: true }),
    box([side * 2, 4.25, 4.5], [2.5, 1, 1.5], 'living.base'),
    box([side * 1.25, 0.75, 5], [2, 1.5, 1.5], 'mat.youngleaf.base'),
  ];
}

export const mosslingLight: ModelPart[] = [
  box([0, 3, 0], [7, 5, 9], 'living.hi', { name: 'body' }),
  box([0, 2, 0], [9, 3.5, 7], 'living.base'),
  box([0, 5.5, -0.25], [6.5, 1.5, 7], 'living.base'),
  ...face(-1, 0.5), ...face(1, 0.75),
  box([0, 2, 4.5], [1, 0.5, 0.5], 'ink.line'),
  box([0.5, 2, -5], [2.5, 2, 1.5], 'mat.youngleaf.base'),

  box([0.25, 6.5, -0.25], [7.5, 1, 7.5], 'living.glow'),
  box([0.5, 7.5, -0.5], [6, 1.5, 6], 'mat.youngleaf.base'),
  box([2.29, 7.225, -0.5], [2.18, 1.75, 4.1], 'mat.youngleaf.base', { joint: 'cap' }),
  box([1.5, 8.75, -0.5], [4.5, 2, 4.5], 'mat.youngleaf.hi', { rot: [0, 0, -0.2], joint: 'cap' }),
  box([4.25, 8.5, -0.5], [3, 1.5, 2.5], 'mat.youngleaf.base', { rot: [0, 0, -0.7], joint: 'cap' }),
  box([5.5, 6.5, -0.5], [1.5, 3, 1.5], 'mat.youngleaf.hi', { rot: [0, 0, 0.1], joint: 'cap' }),
  box([5.75, 4.5, -0.5], [2, 2, 2], 'living.glow', { glow: true, joint: 'cap' }),
];

export const mosslingJoints = { cap: [0.5 * TX, 8 * TX, -0.5 * TX] } as const;

const SNORE = 4.8;
const sleep = memory({ deep: 0 });

export const mosslingMotion: Motion = r => {
  const own = sleep(r), at = r.t % SNORE;
  own.deep = toward(own.deep, r.state === 'rest' ? 1 : 0, 3, r.dt);
  const breath = at < 1.3 ? Math.sin(at / 1.3 * Math.PI / 2) ** 2 : at < 2.6 ? Math.cos((at - 1.3) / 1.3 * Math.PI / 2) ** 2 : 0;
  r.turn('cap', 0, 0, (0.42 + 0.2 * own.deep) * breath);
  if (r.every(SNORE, 1 - 1.6 / SNORE) || (r.state === 'rest' && r.every(SNORE, 1 - 2.2 / SNORE))) {
    r.mote('cap', [7, -2.5, 0], { color: pal('living.hi'), size: 1.1, life: 1.4, v: [0.1, 0.2, 0] });
  }
};

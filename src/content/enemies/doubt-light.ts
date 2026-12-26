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

const husk = pal('husk.doubt.dark');
const coat = pal('husk.doubt.hi');
const dusk = pal('mat.slate.dark');
const stone = pal('cold.rim');

function eye(x: number, y: number): ModelPart {
  return { ...box([x, y, 4.25], [2, 2, 0.5], pal('cold.white')), name: 'tell', glow: true };
}

export const doubtLight: ModelPart[] = [
  box([0, 3, -0.5], [10, 6, 7], husk, { name: 'body' }),
  box([-0.5, 9, -0.5], [8, 8, 6], coat),
  box([0, 16, 1], [7, 6, 6], coat),
  box([0, 15.5, 3.5], [6, 3.5, 1.5], pal('ink.void'), { inlay: true }),
  eye(-1.75, 15.25), eye(1.5, 15.75),
  box([-5, 20.5, 1.5], [2.5, 2.5, 4.5], stone, { joint: 'hook' }),
  box([0, 22.5, 1.5], [12, 2.5, 5], stone, { joint: 'hook' }),
  box([6, 17.5, 1.5], [2.5, 8.5, 4.5], stone, { joint: 'hook' }),
  box([4, 12.5, 2], [6, 2.5, 5], stone, { joint: 'hook' }),
  box([1, 10.5, 3.5], [3, 3, 3], stone),
  box([0.5, 6.5, 5.5], [3.5, 3, 3], stone),
  box([-4.5, 9, 2], [2.5, 6, 3], dusk, { rot: [0, 0, 0.3], name: 'armL' }),
  box([4, 9, 2], [2.5, 6, 3], dusk, { rot: [0, 0, -0.3], name: 'armR' }),
  box([-3, 6.5, 4.5], [5, 2, 2.5], dusk, { rot: [0, 0, -0.25] }),
  box([3, 6.5, 4], [5, 2, 2.5], dusk, { rot: [0, 0, 0.3] }),
  box([3, 3, -6], [6.5, 5.5, 5.5], dusk, { rot: [0, 0.3, 0] }),
  box([4, 6, -6], [3, 2, 3], stone, { rot: [0, 0.3, 0] }),
  box([-4.5, 1.5, 3.5], [3, 2.5, 3], dusk),
];

export const doubtJoints = { hook: [4 * TX, 12.5 * TX, 2 * TX] } as const;

const question = memory({ nod: 0, lean: 0, was: '' });

export const doubtMotion: Motion = r => {
  const q = question(r);
  const asks = r.state === 'decide' || r.state === 'reach', commits = r.state === 'commit' || r.state === 'press';
  const nod = asks ? -0.12 - 0.2 * r.pulse : commits ? 0.42 : r.state === 'flinch' ? -0.12 : 0;
  const lean = asks ? 0.2 * r.wave(2.4) * (1 - r.pulse) : r.state === 'recover' ? 0.18 : r.state === 'flinch' ? -0.12 : 0;
  q.nod = toward(q.nod, nod, commits ? 26 : 9, r.dt);
  q.lean = toward(q.lean, lean, asks ? 18 : 7, r.dt);
  r.turn('hook', q.nod, 0, q.lean);
  if (r.state === 'flinch' && q.was !== 'flinch') {
    r.mote(null, [3, 7, -8], { color: stone, size: 1.4, life: 0.8, v: [0.2, 1.4, -0.7], falls: true });
  }
  q.was = r.state;
};

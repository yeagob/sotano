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

const husk = pal('path.body.shadow');
const cup = pal('path.body.dark');
const lip = pal('mat.youngleaf.hi');

function eye(x: number, y: number): ModelPart {
  return { ...box([x, y, 2.75], [2, 2, 0.5], pal('cold.white')), name: 'tell', glow: true };
}

export const cravingLight: ModelPart[] = [
  box([0, 10.5, -2.5], [9.5, 11, 4], husk, { name: 'body' }),
  box([0, 5, 0.5], [10, 3, 8], cup),
  box([0, 3, 0.5], [3, 2.5, 3], husk),
  box([0, 1, 0.5], [7, 2, 6], cup),
  box([0, 11, 1], [7, 10.5, 2], pal('ink.void'), { inlay: true, rot: [0.18, 0, 0] }),
  eye(-1.5, 13.5), eye(1.75, 13.75),
  box([-4.5, 12, 1.5], [2.5, 13, 5.5], cup),
  box([4.5, 11, 1.5], [2.5, 11, 5.5], cup),
  box([-6, 17.5, 0.5], [3, 2.5, 8], lip),
  box([6, 15.5, 0.5], [3, 2.5, 8], lip),
  box([0, 16.5, -3], [9, 2.5, 4], lip),
  box([0, 16, 1], [7.5, 2.5, 5], husk),
  box([0, 7, 3.5], [7.5, 1.5, 2.5], lip, { joint: 'jaw' }),
  box([-2, 8, 3.5], [1, 2.5, 1.5], lip, { joint: 'jaw' }),
  box([1.5, 7.5, 3.5], [1, 2, 1.5], lip, { joint: 'jaw' }),
  box([-6.5, 11, 0], [2.5, 4, 4], husk),
  box([6.5, 10, 0], [2.5, 4, 4], husk),
  box([-6.5, 10.5, 4], [2, 2, 6], cup, { name: 'armL' }),
  box([0.5, 0.5, 3.5], [3.5, 2.5, 1.5], lip, { parent: 'armL' }),
  box([6.5, 7, 1.5], [2, 6, 2], cup, { name: 'armR' }),
];

export const cravingJoints = { jaw: [0, 6.5 * TX, 2.5 * TX] } as const;

const appetite = memory({ gape: 0, last: 0 });

export const cravingMotion: Motion = r => {
  const a = appetite(r), swelling = r.pulse > a.last;
  a.last = r.pulse;
  a.gape = toward(a.gape, swelling ? Math.min(1, r.pulse * 2.5) : 0, swelling ? 12 : 18, r.dt);
  r.turn('jaw', 0.95 * a.gape);
  r.shift('jaw', 0, 0, 2 * a.gape);
};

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

const husk = pal('husk.panic.base');
const crust = pal('husk.panic.hi');
const flare = pal('captive.ember');
const bone = pal('cold.rim');

function eye(x: number, y: number): ModelPart {
  return { ...box([x, y, 4.75], [2, 2.5, 0.5], pal('cold.white')), name: 'eye', glow: true };
}

export const panicLight: ModelPart[] = [
  box([-2, 8, 0], [8, 8.5, 8.5], husk, { name: 'body' }),
  box([4.5, 8.5, 0], [3, 8.5, 8], crust, { rot: [0, 0, -0.1], joint: 'half' }),
  box([2.5, 8, 0], [1.5, 8, 7.5], flare, { glow: true, name: 'core', eye: false, joint: 'light' }),
  box([-2, 8.5, 4], [6.5, 7, 1.5], pal('ink.void'), { inlay: true }),
  eye(-3.75, 9.25), eye(-0.5, 9.75),
  box([-2, 6, 4], [4.5, 1, 2], bone),
  box([2.5, 10.5, 4], [3.5, 1, 2], bone, { rot: [0, 0, 0.2] }),
  box([2.5, 6, 4], [3.5, 1, 2], bone, { rot: [0, 0, -0.25] }),
  box([2.5, 8.5, -4], [3.5, 1, 1.5], bone, { rot: [0, 0, 0.2] }),
  box([-6.5, 8.5, 0.5], [2, 7, 3], crust, { rot: [0, 0, -0.1] }),
  box([7, 8.5, 0.5], [2, 7, 3], crust, { rot: [0, 0, 0.1], joint: 'half' }),
  box([-5.5, 12, 2.5], [4.5, 2.5, 5], bone),
  box([5.5, 13, 2.5], [4.5, 2.5, 5], bone, { joint: 'half' }),
  box([-2.5, 14, -1], [2, 5, 2], flare, { rot: [0, 0, 0.35] }),
  box([1.5, 14.5, -1.5], [2, 6, 2], flare, { rot: [-0.3, 0, -0.1] }),
  box([4, 14, -1.5], [1.5, 5, 2], flare, { rot: [-0.2, 0, -0.5], joint: 'half' }),
  box([-3.5, 2.5, 2], [2, 4, 2], crust, { name: 'legL' }),
  box([3.5, 2.5, 2], [2, 4, 2], crust, { name: 'legR' }),
  box([-4, 2.5, -2.5], [2, 5, 2], crust),
  box([4, 2.5, -2.5], [2, 5, 2], crust),
];

export const panicJoints = { half: [3.5 * TX, 4.5 * TX, 0], light: [1.75 * TX, 8 * TX, 0] } as const;

const seam = memory({ open: 0, last: 0 });

export const panicMotion: Motion = r => {
  const s = seam(r), swelling = r.state === 'swell', step = swelling ? Math.round(r.pulse * 3) : 0;
  if (step > s.last) {
    r.mote(null, [3, step === 2 ? 6 : 10.5, 6], { color: bone, size: 0.9, life: 0.7, v: [0.4, 1.1, 0.9], drift: 0.4, falls: true, len: 2 });
  }
  s.last = step;
  const fear = r.state !== 'calm' && r.speed > 0.5 ? 0.12 * Math.abs(r.wave(5.5)) : 0;
  s.open = toward(s.open, swelling ? step / 3 : fear, swelling ? 30 : 14, r.dt);
  const shake = swelling ? 0.05 * r.wave(11) * s.open : 0;
  r.turn('half', 0, 0, -0.3 * s.open + shake);
  r.shift('half', 2.2 * s.open, 0, 0);
  r.grow('light', 1 + 2.2 * s.open, 1, 1);
};

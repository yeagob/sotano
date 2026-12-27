import { TX, type ModelPart } from '../../../src/enemies/types';
import type { Motion } from '../../../src/render/rig';
import { memory, toward } from '../../../src/render/ease';
import { pal, type PalToken } from '../../../src/content/palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
function box(pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart {
  return { pos: blocks(pos), size: blocks(size), color: pal(token), ...extra };
}

const side = (s: -1 | 1): ModelPart[] => {
  const leaf = s < 0 ? 'left' : 'right';
  return [
    box([s * 6.5, 15.5, 0], [3, 24, 5.5], 'limestone.hi'),
    box([s * 6.5, 5.25, 0], [3.5, 2.5, 6.5], 'limestone.base'),
    box([s * 6.25, 27.5, 0], [4, 2, 6.5], 'limestone.base'),
    box([s * 5.5, 30.25, 0], [4, 5.5, 6], 'limestone.hi', { rot: [0, 0, s * 0.6] }),
    box([s * 4, 27, 0], [3.5, 3, 4.5], 'limestone.base', { rot: [0, 0, s * 0.78] }),
    box([s * 2.5, 16, -0.5], [5, 24.5, 1.5], 'limestone.dark', { joint: leaf }),
    box([s * 2.75, 21, 0.25], [3, 6, 1], 'limestone.base', { joint: leaf }),
    box([s * 2.75, 10.5, 0.25], [3, 8, 1], 'limestone.base', { joint: leaf }),
  ];
};

export const boundaryLight: ModelPart[] = [
  box([0, 30, 0], [8, 4, 5], 'limestone.dark', { name: 'body' }),
  box([0, 1.5, 0], [16, 3, 11], 'limestone.dark'),
  box([0, 3.5, 0], [14.5, 1.5, 9], 'limestone.base'),
  ...side(-1), ...side(1),
  box([0, 34.75, 0], [8.5, 8.5, 6.5], 'limestone.hi'),
  box([0, 39.5, 0], [6, 2, 5], 'limestone.base'),
  box([0, 34.5, 3.25], [6.5, 5, 1], 'ink.void'),
  box([0, 34.5, 3.75], [3.5, 3.5, 0.5], 'cold.white', { name: 'tell', glow: true }),
  box([0, 34.5, 4.125], [7, 5.5, 0.75], 'limestone.base', { joint: 'lid' }),
];

export const boundaryJoints = {
  left: blocks([-5, 15.75, -0.5]), right: blocks([5, 15.75, -0.5]), lid: blocks([0, 37.25, 4.125]),
} as const;

const feel = memory({ joy: 0, shut: 0, wake: 0 });
const ease = (n: number) => { const x = Math.min(1, Math.max(0, n)); return x * x * (3 - 2 * x); };

export const boundaryMotion: Motion = r => {
  const own = feel(r), awake = r.kin === 'hostile', leaving = r.signs?.leaving ?? 0;
  const closed = !awake && (r.hurt > 0 || !!r.signs?.silent);
  own.joy = toward(own.joy, r.touched > 0 ? 1 : 0, r.touched > 0 ? 10 : 2.5, r.dt);
  own.shut = toward(own.shut, closed ? 1 : 0, closed ? 16 : 2.5, r.dt);
  own.wake = toward(own.wake, awake ? 1 : 0, awake ? 9 : 2, r.dt);
  const breath = 0.5 + 0.5 * r.wave(0.14), out = ease(leaving / 0.6);
  const wide = Math.max(own.wake, out, 0.7 * own.joy * (1 - own.shut));
  const calm = 0.4 + 0.08 * breath, lifted = calm + (0.12 - calm) * wide;
  r.grow('lid', 1, lifted + (1 - lifted) * own.shut * (1 - wide), 1);
  const open = 0.32 * own.joy * (1 - own.shut) + 0.5 * own.wake * (1 - r.pulse) + 1.6 * out;
  r.turn('left', 0, -open);
  r.turn('right', 0, open);
  if (awake) {
    r.look(0, 0);
    r.express({ open: 1 - 0.65 * r.pulse, slant: 0.2 + 0.7 * r.pulse, cheek: 0.1 * r.pulse });
  } else r.express({ slant: 0 });
  if (leaving > 0 && r.every(0.16)) r.mote(null, [0, 14, 0], { color: pal('limestone.hi'), size: 0.8, life: 1.2, v: [0, 0.5, 0.5], spread: 4, drift: 0.2 });
  else if (awake && !r.pulse && r.every(1.2)) r.mote(null, [0, 27, 2], { color: pal('limestone.dark'), size: 0.7, life: 0.7, spread: 3, falls: true });
};

export default { model: boundaryLight, joints: boundaryJoints, motion: boundaryMotion, face: { blink: 7, glance: 5 } };

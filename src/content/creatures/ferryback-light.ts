import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { pal, type PalToken } from '../palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
function box(pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart {
  return { pos: blocks(pos), size: blocks(size), color: pal(token), ...extra };
}

function side(s: -1 | 1): ModelPart[] {
  return [
    box([s * 2.75, 5, 8], [2, 2, 1.5], 'ink.void', { glow: true }),
    box([s * 2.75, 4.75, 8.75], [1.25, 1, 0.5], 'living.glow', { name: 'tell', glow: true }),
    box([s * 2.75, 6.25, 8], [2.75, 1, 2.25], 'el.water.surface'),
    box([s * 8.5, 3.75, 2.5], [5, 0.75, 3], 'el.water.surface', { name: s < 0 ? 'armL' : 'armR', rot: [0, s * 0.4, -s * 0.2] }),
    box([s * 7.75, 3.5, -4], [3.5, 0.75, 2.5], 'el.water.surface', { rot: [0, s * 0.6, -s * 0.2] }),
    box([s * 3.125, 7, 0], [5.75, 2, 8], s < 0 ? 'mat.bough.hi' : 'mat.bough.base'),
  ];
}

export const ferrybackLight: ModelPart[] = [
  box([0, 4, 0], [14, 4, 10], 'el.water.body', { name: 'body' }),
  box([0, 1.75, 0.25], [11, 1, 8], 'limestone.hi'),
  box([0, 4.75, 6.25], [7, 3, 4], 'el.water.body'),
  box([0, 3.25, 6.5], [6, 1, 4], 'limestone.hi'),
  ...side(-1), ...side(1),
  box([-5, 8.25, -4.5], [0.75, 5.5, 0.75], 'mat.bough.dark', { joint: 'lamp' }),
  box([-6.25, 11.25, -4.5], [3.5, 0.5, 1.5], 'brass.base', { joint: 'lamp' }),
  box([-7, 10, -4.5], [1.5, 2, 1.25], 'living.glow', { joint: 'lamp' }),
];

export const ferrybackJoints = { lamp: [-5 * TX, 5.75 * TX, -4.5 * TX] } as const;

const SIGNAL = 6;
const ease = (n: number) => { const x = Math.min(1, Math.max(0, n)); return x * x * (3 - 2 * x); };

export const ferrybackMotion: Motion = r => {
  const at = r.t % SIGNAL, call = ease(at / 0.2) * ease((2.4 - at) / 0.6);
  r.turn('lamp', 0, 0, 0.03 * r.wave(0.3) + 0.5 * Math.sin(at * Math.PI * 2 / 1.2) * call);
  if (r.speed > 0.08 && r.every(SIGNAL / 2, 1 - 2 / SIGNAL)) {
    r.mote(null, [r.wave(0.13) > 0 ? 5 : -5, 1.5, -6], { color: pal('el.water.surface'), size: 1.2, life: 1.4, v: [0, 0, -0.3] });
  }
};

import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { pal } from '../palette';
import { beat } from './beat';

type Triple = ModelPart['size'];
export function box(pos: Triple, size: Triple, color: number, extra: Partial<ModelPart> = {}): ModelPart {
  return {
    pos: [pos[0] * TX, pos[1] * TX, pos[2] * TX],
    size: [size[0] * TX, size[1] * TX, size[2] * TX],
    color, ...extra,
  };
}

const stone = pal('el.water.fog');
const leaf = pal('el.water.body');
const edge = pal('el.water.surface');
const socket = pal('ink.void');
const diamond: Triple = [0, 0, Math.PI / 4];

function side(sign: -1 | 1): ModelPart[] {
  const leg = sign < 0 ? 'legL' : 'legR';
  const pivot = 9;
  return [
    box([sign * 8, pivot, 0], [6, 17.6, 3.3], stone, { name: leg }),
    box([0, 2.55 - pivot, 0], [8, 3.4, 7.5], leaf, { parent: leg }),
    box([sign * 5.5, 16, 2], [10.5, 17.5, 8], leaf),
    box([sign * 12, 16, -0.5], [3.5, 17, 12.5], edge),
    // Leaves end at z=6. Each socket is buried 0.25 texel, each lens 0.25.
    box([sign * 6, 21.25, 6.75], [5, 3.5, 2], socket, { inlay: true }),
    box([sign * 6, 21.5, 7.75], [2, 2, 0.5], pal('cold.white'), { glow: true, name: 'tell' }),
  ];
}

/** 01L, in texels, +Z forward. The lock and its seam sit in both leaves. */
export const resistanceLight: ModelPart[] = [
  box([0, 16.25, -1.5], [24.5, 18.5, 9.5], stone, { name: 'body' }),
  ...side(-1), ...side(1),
  box([0, 25, -0.25], [28, 3.5, 14], leaf, { joint: 'lintel' }),
  box([0, 27, -0.5], [28.5, 2, 15], edge, { joint: 'lintel' }),
  box([0, 17, 7], [6, 6, 2.5], socket, { rot: diamond, joint: 'lock' }),
  box([0, 17, 8.5], [4.5, 4.5, 1.5], edge, { rot: diamond, joint: 'lock' }),
  box([0, 17, 9.5], [3, 3, 1], pal('el.water.foam'), { rot: diamond, glow: true, joint: 'lock' }),
  box([0, 17, 10], [1, 2, 0.5], socket, { inlay: true, joint: 'lock' }),
  // The seam echoes the existing windup. No extra target, halo or timer.
  box([0, 11, 6.25], [1, 6.5, 1.5], edge, { name: 'core', eye: false, glow: true }),
];

export const resistanceJoints = {
  lintel: [0, 23.5 * TX, -6 * TX],
  lock: [0, 17 * TX, 8 * TX],
} as const;

const plaster = pal('mat.ashlar.hi');

export const resistanceMotion: Motion = r => {
  const b = beat(r), force = r.pulse > 0.15 ? r.pulse : 0;
  if (b.struck(r)) {
    b.since = 0;
    for (let i = 0; i < 4; i++) r.mote(null, [i % 2 ? 12 : -12, 23, i < 2 ? 7 : -7], {
      color: plaster, size: 1.8, life: 1.2, v: [i % 2 ? 0.45 : -0.45, -0.6, i < 2 ? 0.4 : -0.4], spread: 2, drift: 0.12,
    });
  }
  const held = b.ease(r, force, force > b.at ? 16 : 50);
  const jolt = Math.exp(-7 * b.since) * Math.abs(Math.sin(b.since * 20));
  r.turn('lintel', -0.78 * held - 0.16 * jolt, 0, 0.012 * held * r.wave(11));

  const rattle = r.t % 3.6;
  const tried = force || rattle > 0.5 ? 0 : 0.24 * Math.sin(rattle * 25) * (1 - rattle / 0.5);
  const click = Math.floor(held * 4) + Math.min(1, held * 4 % 1 * 3);
  r.turn('lock', 0, 0, tried - click * Math.PI / 8);
};

import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { pal, type PalToken } from '../palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
function box(pos: Triple, size: Triple, token: PalToken, rot?: Triple): ModelPart {
  return { pos: blocks(pos), size: blocks(size), color: pal(token), ...(rot && { rot }) };
}

// The study's 19 retained boxes. +Z faces the player. Keep all coordinates in
// model space so the game, its still captures and the viewer see the same pose.
function side(s: number): ModelPart[] {
  return [
    // The lens sits halfway through the front face of the dark socket.
    // The socket itself cuts back into the brow, even on the tilted side.
    { ...box([s * 1.53, 5.18, 3.42], [1.06, 1.32, 0.96], 'ink.void'), glow: true },
    { ...box([s * 1.39, 5.46, 3.9], [0.46, 0.46, 0.26], 'living.glow'), name: 'tell', glow: true },

    // The elbows and luminous buds rise from a buried root.
    { ...box([s * 0.92, 6.48, 2.21], [0.43, 1.75, 0.48], 'mat.leaf.outline', [0.16, 0, -s * 0.24]), joint: 'feelers' },
    { ...box([s * 1.5, 7.71, 2.63], [0.46, 1.48, 0.45], 'mat.leaf.base', [0.37, 0, -s * 0.45]), joint: 'feelers' },
    { ...box([s * 1.92, 8.59, 2.97], [0.8, 0.85, 0.82], 'living.glow', [0.37, 0, -s * 0.45]), glow: true, joint: 'feelers' },

    // Jumping leg with a raised knee and a single folded wing.
    box([s * 1.72, 2.36, -0.47], [0.85, 2.9, 1.1], 'mat.youngleaf.hi', [-0.67, 0, -s * 0.38]),
    box([s * 2.27, 1.82, -2.19], [0.62, 4, 0.68], 'mat.leaf.base', [0.65, 0, -s * 0.18]),
    { ...box([s * 1.54, 4.56, -1.35], [1.5, 0.75, 4.2], 'mat.youngleaf.base', [-0.095, s * 0.18, -s * 0.09]), joint: 'wings' },
  ];
}

export const chirperLight: ModelPart[] = [
  { ...box([0, 3, -0.65], [3.3, 2.65, 4.7], 'mat.leaf.outline'), name: 'body' },
  box([0, 4.65, 2], [3.75, 2.85, 2.65], 'mat.leaf.base', [-0.08, 0, 0.04]),
  box([0, 3.875, 3.15], [2.28, 0.7, 1.2], 'mat.youngleaf.hi', [-0.1, 0, 0]),
  ...side(-1), ...side(1),
];

export const chirperJoints = { feelers: [0, 5.8 * TX, 2.1 * TX], wings: [0, 4.7 * TX, 0.4 * TX] } as const;

const LISTEN = 5.2;
const ease = (n: number) => { const x = Math.min(1, Math.max(0, n)); return x * x * (3 - 2 * x); };

export const chirperMotion: Motion = r => {
  const at = r.t % LISTEN, side = Math.floor(r.t / LISTEN) % 2 ? 1 : -1;
  const prick = ease(at / 0.14) * ease((1.9 - at) / 0.5);
  r.turn('feelers', 0.5 * prick - 0.16 * Math.min(1, r.speed) * (1 - prick), 0.7 * side * prick, -0.32 * side * prick);
  r.grow('feelers', 1, 1 + 0.5 * prick, 1);
  r.turn('wings', (0.5 + 0.12 * r.wave(8)) * prick);
  if (r.every(LISTEN, 1 - 0.14 / LISTEN)) {
    r.mote('feelers', [side * 1.9, 3.6, 1], { color: pal('living.glow'), size: 0.4, life: 0.6, v: [side * 0.08, 0.35, 0], len: 1.6 });
  }
};

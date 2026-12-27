// Baseline geometry only, yeagob/sotano @ 3d49443. Never included by the game.
import { pal } from '../../src/content/palette';
import { TX, type ModelPart } from '../../src/enemies/types';

export const before: ModelPart[] = [
  { size: [6 * TX, 4 * TX, 4 * TX], pos: [0, 2 * TX, 0], color: pal('husk.doubt.hi'), name: 'body' },
  { size: [6 * TX, 4 * TX, 0.5 * TX], pos: [0, 2 * TX, 2.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-1.25 * TX, 2 * TX, 2.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [1.75 * TX, 2 * TX, 2.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [3 * TX, 4 * TX, 3 * TX], pos: [-4 * TX, 4 * TX, 0], color: pal('cold.dim'), rot: [0, 0, 0.6] },
  { size: [3 * TX, 2 * TX, 3 * TX], pos: [-5 * TX, 6 * TX, 0], color: pal('cold.rim'), rot: [0, 0, 0.6] },
  { size: [3 * TX, 2 * TX, 3 * TX], pos: [4 * TX, TX, 0], color: pal('cold.dim'), rot: [0, 0, 0.6] },
  { size: [2 * TX, 2 * TX, 2 * TX], pos: [5 * TX, 0, 0], color: pal('cold.rim'), rot: [0, 0, 0.6] },
];

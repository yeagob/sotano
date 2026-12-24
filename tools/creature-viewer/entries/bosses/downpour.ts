import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { beats, type View } from './resistance';

const before: ModelPart[] = [
  { size: [30 * TX, 6 * TX, 30 * TX], pos: [0, 26 * TX, 0], color: pal('husk.doubt.dark'), name: 'body' },
  { size: [30 * TX, 2 * TX, 30 * TX], pos: [0, 29 * TX, 0], color: pal('husk.doubt.hi') },
  { size: [4 * TX, 4 * TX, TX / 2], pos: [-4 * TX, 22 * TX, 15.25 * TX], color: pal('ink.void') },
  { size: [4 * TX, 4 * TX, TX / 2], pos: [4 * TX, 22 * TX, 15.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [-4 * TX, 22.5 * TX, 15.5 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [4 * TX, 22.5 * TX, 15.5 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
];

const pose = (view: View, t: number, action: boolean) => {
  const state = beats(view, t, action, 0.45, 1.5, 0, 0.1);
  return { state, move: 1, act: t % 2.95 - 0.55, pulse: (view.group.scale.x - 1) / 0.35 };
};

export default { id: 'downpour', before, span: 3.6, center: 21.5 / 16, pose };

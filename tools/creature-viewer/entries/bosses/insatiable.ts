import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { beats, type View } from './resistance';

const before: ModelPart[] = [
  { size: [26 * TX, 18 * TX, 26 * TX], pos: [0, 12 * TX, 0], color: pal('husk.doubt.dark'), name: 'body' },
  { size: [30 * TX, 4 * TX, 30 * TX], pos: [0, 22 * TX, 0], color: pal('husk.doubt.base') },
  { size: [14 * TX, 2 * TX, 14 * TX], pos: [0, 23.5 * TX, 0], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [-4 * TX, 4 * TX, 13.25 * TX], color: pal('cold.white'), glow: true, name: 'core' },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [4 * TX, 4 * TX, 13.25 * TX], color: pal('cold.white'), glow: true, name: 'core' },
];

const pose = (view: View, t: number, action: boolean) => {
  const state = beats(view, t, action, 0.8, 1.2, 0.5, 0.1);
  return { state, move: 1, act: t % 3.0 - 0.9, pulse: (view.group.scale.x - 1) / 0.35 };
};

export default { id: 'insatiable', before, span: 3.7, center: 13 / 16, pose };

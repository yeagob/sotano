import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { beats, type View } from './resistance';

const before: ModelPart[] = [
  { size: [24 * TX, 30 * TX, 10 * TX], pos: [0, 15 * TX, 0], color: pal('husk.doubt.base'), name: 'body' },
  { size: [24 * TX, 4 * TX, 12 * TX], pos: [0, 30 * TX, 0], color: pal('husk.doubt.hi') },
  { size: [6 * TX, 2 * TX, TX / 2], pos: [-4 * TX, 19 * TX, 5.25 * TX], color: pal('ink.void') },
  { size: [6 * TX, 2 * TX, TX / 2], pos: [4 * TX, 19 * TX, 5.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [-4 * TX, 19 * TX, 5.5 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [4 * TX, 19 * TX, 5.5 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [6 * TX, 3 * TX, 6 * TX], pos: [0, 3 * TX, 0], color: pal('husk.doubt.dark'), name: 'core' },
];

const pose = (view: View, t: number, action: boolean) => {
  const state = beats(view, t, action, 0.6, 0.9, 0, 0.1);
  return { state, move: 2, act: t % 2.5 - 0.7, pulse: (view.group.scale.x - 1) / 0.35 };
};

export default { id: 'overwhelm', before, span: 4.4, center: 19 / 16, pose };

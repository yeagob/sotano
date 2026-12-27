import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { beats, type View } from './resistance';

const before: ModelPart[] = [
  { size: [6 * TX, 40 * TX, 8 * TX], pos: [-8 * TX, 20 * TX, 0], color: pal('husk.doubt.base'), name: 'body' },
  { size: [6 * TX, 40 * TX, 8 * TX], pos: [8 * TX, 20 * TX, 0], color: pal('husk.doubt.base') },
  { size: [26 * TX, 6 * TX, 8 * TX], pos: [0, 40 * TX, 0], color: pal('husk.doubt.hi') },
  { size: [8 * TX, 8 * TX, TX / 2], pos: [0, 26 * TX, 4.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [-1.5 * TX, 27 * TX, 4.5 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [1.5 * TX, 27 * TX, 4.5 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
];

const pose = (view: View, t: number, action: boolean) => {
  const state = beats(view, t, action, 0.75, 0.7, 0, 0.1);
  return { state, move: 1, act: t % 2.45 - 0.85, pulse: (view.group.scale.x - 1) / 0.35 };
};

export default { id: 'threshold-guardian', before, span: 5, center: 23 / 16, pose };

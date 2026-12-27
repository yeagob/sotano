import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { beats, type View } from './resistance';

const before: ModelPart[] = [
  { size: [10 * TX, 10 * TX, 10 * TX], pos: [0, 10 * TX, 0], color: pal('husk.doubt.dark'), name: 'body' },
  { size: [4 * TX, 4 * TX, TX / 2], pos: [-2 * TX, 13 * TX, 5.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [4 * TX, 4 * TX, TX / 2], pos: [2 * TX, 13 * TX, 5.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [6 * TX, 6 * TX, TX], pos: [-12 * TX, 10 * TX, 0], color: pal('paper.base') },
  { size: [6 * TX, 6 * TX, TX], pos: [12 * TX, 10 * TX, 0], color: pal('paper.base') },
  { size: [6 * TX, 6 * TX, TX], pos: [0, 10 * TX, 12 * TX], color: pal('paper.base') },
  { size: [6 * TX, 6 * TX, TX], pos: [0, 10 * TX, -12 * TX], color: pal('paper.base') },
  { size: [6 * TX, 6 * TX, TX], pos: [9 * TX, 10 * TX, 9 * TX], color: pal('paper.base') },
  { size: [6 * TX, 6 * TX, TX], pos: [-9 * TX, 10 * TX, -9 * TX], color: pal('paper.base') },
];

const pose = (view: View, t: number, action: boolean) => {
  const beat = t % 2.4;
  const pulse = action && beat < 0.8 ? 0.5 * Math.sqrt(beat / 0.8) : 0;
  beats(view, 0, false, 0.35, 0.4, 0);
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  return { state: 'move', stage: 2, pulse };
};

export default { id: 'many-faces', before, span: 4.2, center: 16 / 16, pose };

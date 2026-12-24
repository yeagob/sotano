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

const pose = (view: View, t: number, action: boolean) => beats(view, t, action, 0.35, 0.4, 0.4);

export default { id: 'many-faces', before, span: 4.2, center: 16 / 16, pose };

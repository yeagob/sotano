import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { beats, type View } from './resistance';

const before: ModelPart[] = [
  { size: [30 * TX, 12 * TX, 10 * TX], pos: [0, 12 * TX, 0], color: pal('paper.dark'), name: 'body' },
  { size: [30 * TX, 2 * TX, 10 * TX], pos: [0, 19 * TX, 0], color: pal('paper.base') },
  { size: [2 * TX, 8 * TX, 2 * TX], pos: [-12 * TX, 26 * TX, 4 * TX], color: pal('paper.base') },
  { size: [2 * TX, 8 * TX, 2 * TX], pos: [-8 * TX, 26 * TX, 4 * TX], color: pal('paper.base') },
  { size: [2 * TX, 8 * TX, 2 * TX], pos: [-4 * TX, 26 * TX, 4 * TX], color: pal('paper.base') },
  { size: [2 * TX, 8 * TX, 2 * TX], pos: [0, 26 * TX, 4 * TX], color: pal('paper.base') },
  { size: [2 * TX, 8 * TX, 2 * TX], pos: [4 * TX, 26 * TX, 4 * TX], color: pal('paper.base') },
  { size: [2 * TX, 8 * TX, 2 * TX], pos: [8 * TX, 26 * TX, 4 * TX], color: pal('paper.base') },
  { size: [2 * TX, 8 * TX, 2 * TX], pos: [12 * TX, 26 * TX, 4 * TX], color: pal('paper.base') },
  { size: [4 * TX, 4 * TX, TX / 2], pos: [0, 13 * TX, 5.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [-1 * TX, 13.5 * TX, 5.5 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [1 * TX, 13.5 * TX, 5.5 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
];

const pose = (view: View, t: number, action: boolean) => beats(view, t, action, 0.5, 2, 0);

export default { id: 'verdict', before, span: 3.9, center: 19 / 16, pose };

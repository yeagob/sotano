import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { beats, type View } from './resistance';

const before: ModelPart[] = [
  { size: [18 * TX, 30 * TX, 4 * TX], pos: [0, 16 * TX, 0], color: pal('brass.dark'), name: 'body' },
  { size: [14 * TX, 26 * TX, 2 * TX], pos: [0, 16 * TX, 2 * TX], color: pal('ink.void') },
  { size: [10 * TX, 2 * TX, TX / 2], pos: [0, 10 * TX, 2.25 * TX], color: pal('paper.base') },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [-2 * TX, 22 * TX, 2.5 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [2 * TX, 22 * TX, 2.5 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [4 * TX, 6 * TX, 4 * TX], pos: [0, 12 * TX, -1 * TX], color: pal('husk.doubt.hi') },
];

const pose = (view: View, t: number, action: boolean) => beats(view, t, action, 0.7, 1.6, 0);

export default { id: 'impostor', before, span: 4.3, center: 19 / 16, pose };

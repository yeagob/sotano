import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { beats, type View } from './resistance';

const before: ModelPart[] = [
  { size: [30 * TX, 10 * TX, 14 * TX], pos: [0, 6 * TX, 0], color: pal('husk.doubt.dark'), name: 'body' },
  { size: [28 * TX, 2 * TX, 12 * TX], pos: [0, 12 * TX, 0], color: pal('husk.doubt.base') },
  { size: [4 * TX, 4 * TX, TX / 2], pos: [-5 * TX, 7 * TX, 7.25 * TX], color: pal('ink.void') },
  { size: [4 * TX, 4 * TX, TX / 2], pos: [5 * TX, 7 * TX, 7.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [-5 * TX, 7.5 * TX, 7.5 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [5 * TX, 7.5 * TX, 7.5 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [4 * TX, 3 * TX, 4 * TX], pos: [0, 14 * TX, -2 * TX], color: pal('husk.doubt.hi') },
];

const pose = (view: View, t: number, action: boolean) => beats(view, t, action, 0.7, 1.6, 0);

export default { id: 'grudge', before, span: 4, center: 10 / 16, pose };

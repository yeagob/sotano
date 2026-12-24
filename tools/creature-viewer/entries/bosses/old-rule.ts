import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { beats, type View } from './resistance';

const before: ModelPart[] = [
  { size: [16 * TX, 40 * TX, 8 * TX], pos: [0, 20 * TX, 0], color: pal('husk.panic.dark'), name: 'body' },
  { size: [18 * TX, 4 * TX, 10 * TX], pos: [0, 42 * TX, 0], color: pal('husk.panic.hi') },
  { size: [10 * TX, 2 * TX, TX / 2], pos: [0, 30 * TX, 4.25 * TX], color: pal('ink.void') },
  { size: [6 * TX, 2 * TX, TX / 2], pos: [-2 * TX, 22 * TX, 4.25 * TX], color: pal('ink.void') },
  { size: [6 * TX, 2 * TX, TX / 2], pos: [2 * TX, 22 * TX, 4.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [-2 * TX, 22.5 * TX, 4.5 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [2 * TX, 22.5 * TX, 4.5 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
];

const pose = (view: View, t: number, action: boolean) => beats(view, t, action, 0.6, 1.6, 0);

export default { id: 'old-rule', before, span: 4.4, center: 23 / 16, pose };

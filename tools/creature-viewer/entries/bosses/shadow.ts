import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { beats, type View } from './resistance';

const before: ModelPart[] = [
  { size: [8 * TX, 26 * TX, 6 * TX], pos: [0, 12 * TX, 0], color: pal('ink.void'), name: 'body' },
  { size: [6 * TX, 6 * TX, 6 * TX], pos: [0, 28 * TX, 0], color: pal('ink.void') },
  { size: [10 * TX, TX, 8 * TX], pos: [0, 6 * TX, 0], color: pal('cold.rim') },
  { size: [8 * TX, TX, TX / 2], pos: [0, 2 * TX, 3.25 * TX], color: pal('cold.dim'), glow: true, name: 'tell' },
];

const pose = (view: View, t: number, action: boolean) => beats(view, t, action, 0.25, 0.35, 0.4);

export default { id: 'shadow', before, span: 3.4, center: 15 / 16, pose };

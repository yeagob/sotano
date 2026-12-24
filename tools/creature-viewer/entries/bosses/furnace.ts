import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { beats, type View } from './resistance';

const before: ModelPart[] = [
  { size: [22 * TX, 30 * TX, 20 * TX], pos: [0, 15 * TX, 0], color: pal('husk.doubt.dark'), name: 'body' },
  { size: [8 * TX, 8 * TX, TX / 2], pos: [0, 5 * TX, 10.25 * TX], color: pal('ink.void') },
  { size: [4 * TX, 4 * TX, TX / 2], pos: [0, 5 * TX, 10.5 * TX], color: pal('cold.white'), glow: true, name: 'core' },
  { size: [6 * TX, 8 * TX, 6 * TX], pos: [0, 34 * TX, 0], color: pal('husk.doubt.base') },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [-6 * TX, 17 * TX, 10.25 * TX], color: pal('cold.dim'), glow: true, name: 'core' },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [6 * TX, 17 * TX, 10.25 * TX], color: pal('cold.dim'), glow: true, name: 'core' },
];

const pose = (view: View, t: number, action: boolean) => beats(view, t, action, 0.3, 0.45, 0.4);

export default { id: 'furnace', before, span: 4.2, center: 21 / 16, pose };

import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [15 * TX, 34 * TX, 10 * TX], pos: [0, 18 * TX, 0], color: pal('paper.dark'), name: 'body' },
  { size: [22 * TX, 4 * TX, 13 * TX], pos: [0, 2 * TX, 0], color: pal('paper.base') },
  { size: [24 * TX, 4 * TX, 12 * TX], pos: [0, 34 * TX, 0], color: pal('paper.dark') },
  { size: [26 * TX, 4 * TX, 14 * TX], pos: [0, 38 * TX, 0], color: pal('paper.base') },
  { size: [4 * TX, 28 * TX, 8 * TX], pos: [-8 * TX, 18 * TX, 2 * TX], color: pal('paper.base') },
  { size: [TX, 24 * TX, TX], pos: [-5 * TX, 20 * TX, 6 * TX], color: pal('ink.line') },
  { size: [4 * TX, 28 * TX, 8 * TX], pos: [8 * TX, 18 * TX, 2 * TX], color: pal('paper.base') },
  { size: [TX, 24 * TX, TX], pos: [5 * TX, 20 * TX, 6 * TX], color: pal('ink.line') },
  { size: [8 * TX, 2 * TX, 2 * TX], pos: [0, 9 * TX, 5.5 * TX], color: pal('paper.base') },
  { size: [8 * TX, 2 * TX, 2 * TX], pos: [0, 13 * TX, 5.5 * TX], color: pal('paper.base') },
  { size: [8 * TX, 2 * TX, 2 * TX], pos: [0, 17 * TX, 5.5 * TX], color: pal('paper.base') },
  { size: [8 * TX, 8 * TX, TX], pos: [0, 25 * TX, 5.5 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, TX], pos: [0, 25 * TX, 6.5 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
];

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = t % 3.6;
  const aiming = action && beat >= 1 && beat < 2;
  const pulse = aiming ? (beat - 1) / 1 : 0;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  return aiming ? 'decree' : action && beat >= 2 ? 'recover' : 'stand';
}

export default { id: 'dogma', before, span: 4.2, center: 1.3, pose };

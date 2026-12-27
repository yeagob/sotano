import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [4 * TX, 12 * TX, 4 * TX], pos: [0, 6 * TX, 0], color: pal('paper.dark'), name: 'body' },
  { size: [10 * TX, 2 * TX, 6 * TX], pos: [0, TX, 0], color: pal('paper.base') },
  { size: [13 * TX, 2 * TX, 4 * TX], pos: [0, 12 * TX, 0], color: pal('paper.base') },
  { size: [6 * TX, 5 * TX, 5 * TX], pos: [0, 9 * TX, 0], color: pal('paper.hi') },
  { size: [2 * TX, 4 * TX, 4 * TX], pos: [-5 * TX, 10 * TX, 0], color: pal('paper.base') },
  { size: [TX, 2 * TX, TX], pos: [-3 * TX, 12.5 * TX, 2 * TX], color: pal('ink.line') },
  { size: [2 * TX, 4 * TX, 4 * TX], pos: [5 * TX, 10 * TX, 0], color: pal('paper.base') },
  { size: [TX, 2 * TX, TX], pos: [3 * TX, 12.5 * TX, 2 * TX], color: pal('ink.line') },
  { size: [6 * TX, 4 * TX, 0.5 * TX], pos: [0, 9 * TX, 2.75 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-1.5 * TX, 9 * TX, 3.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [1.5 * TX, 9 * TX, 3.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
];

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = t % 2.8;
  const aiming = action && beat >= 1 && beat < 1.65;
  const pulse = aiming ? (beat - 1) / 0.65 : 0;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  return aiming ? 'aim' : action && beat >= 1.65 ? 'recover' : 'stand';
}

export default { id: 'shoulds', before, span: 2.4, center: .55, pose };

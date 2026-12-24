import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [18 * TX, 6 * TX, 8 * TX], pos: [0, 3 * TX, 0], color: pal('husk.doubt.dark'), name: 'body' },
  { size: [13 * TX, 3 * TX, 5 * TX], pos: [0, 2 * TX, 3 * TX], color: pal('mat.loam.hi') },
  { size: [10 * TX, 2 * TX, 5 * TX], pos: [0, 3.5 * TX, 4 * TX], color: pal('husk.doubt.hi') },
  { size: [9 * TX, 4 * TX, 0.5 * TX], pos: [0, 5.5 * TX, 4.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-3 * TX, 5.5 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [3 * TX, 5.5 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [5 * TX, 6 * TX, 8 * TX], pos: [-7 * TX, 5 * TX, TX], color: pal('husk.doubt.base'), rot: [0, 0, 0.15] },
  { size: [7 * TX, 2 * TX, 2 * TX], pos: [-4 * TX, 8 * TX, 5 * TX], color: pal('cold.dim'), rot: [0, 0, -0.25] },
  { size: [5 * TX, 6 * TX, 8 * TX], pos: [7 * TX, 5 * TX, TX], color: pal('husk.doubt.base'), rot: [0, 0, -0.15] },
  { size: [7 * TX, 2 * TX, 2 * TX], pos: [4 * TX, 8 * TX, 5 * TX], color: pal('cold.dim'), rot: [0, 0, 0.25] },
];

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = t % 3.6;
  const aiming = action && beat >= 1 && beat < 1.68;
  const pulse = aiming ? (beat - 1) / 0.68 : 0;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  return aiming ? 'aim' : action && beat >= 1.68 ? 'recover' : 'stand';
}

export default { id: 'sulk', before, span: 2.7, center: .4, pose };

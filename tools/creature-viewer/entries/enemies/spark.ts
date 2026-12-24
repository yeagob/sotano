import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [5 * TX, 5 * TX, 4 * TX], pos: [0, 3 * TX, 0], color: pal('husk.panic.hi'), name: 'body' },
  { size: [4 * TX, 4 * TX, 0.5 * TX], pos: [0, 3 * TX, 2.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [0, 3 * TX, 2.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 3 * TX, 2 * TX], pos: [-TX, 6 * TX, 0], color: pal('cold.dim'), rot: [0, 0, -0.44] },
  { size: [2 * TX, 3 * TX, 2 * TX], pos: [0.5 * TX, 8 * TX, 0], color: pal('cold.rim'), rot: [0, 0, -0.66] },
  { size: [TX, 2 * TX, TX], pos: [-3 * TX, 6 * TX, 0], color: pal('cold.body'), rot: [0, 0, 0.6] },
];

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = t % 3.2;
  const warning = action && beat >= 1 && beat < 1.36;
  const pulse = warning ? (beat - 1) / 0.36 : 0;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  return warning ? 'snap' : action && beat >= 1.36 ? 'recover' : 'pace';
}

export default { id: 'spark', before, span: 1.9, center: .45, pose };

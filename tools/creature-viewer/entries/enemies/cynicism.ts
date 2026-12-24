import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [9 * TX, 14 * TX, 7 * TX], pos: [0, 9 * TX, 0], color: pal('husk.doubt.dark'), name: 'body' },
  { size: [11 * TX, 4 * TX, 8 * TX], pos: [0, 16 * TX, 0], color: pal('husk.doubt.hi'), rot: [0, 0, -0.08] },
  { size: [11 * TX, TX, 8 * TX], pos: [0, 18 * TX, 0], color: pal('cold.dim'), rot: [0, 0, -0.08] },
  { size: [5 * TX, 5 * TX, TX], pos: [0, 12 * TX, 4 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, TX], pos: [0.5 * TX, 12 * TX, 5 * TX], color: pal('cold.dim'), glow: true, name: 'tell' },
  { size: [10 * TX, TX, 2 * TX], pos: [0, 7 * TX, 4 * TX], color: pal('cold.dim') },
  { size: [7 * TX, TX, 2 * TX], pos: [0, 5 * TX, 4 * TX], color: pal('cold.dim') },
  { size: [4 * TX, TX, 2 * TX], pos: [0, 3 * TX, 4 * TX], color: pal('cold.dim') },
  { size: [6 * TX, 2 * TX, 6 * TX], pos: [0, TX, 0], color: pal('husk.doubt.hi') },
];

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = t % 3.2;
  const warning = action && beat >= 1 && beat < 1.7;
  const pulse = warning ? (beat - 1) / 0.7 : 0;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  return warning ? 'dim' : action && beat >= 1.7 ? 'recover' : 'back';
}

export default { id: 'cynicism', before, span: 2.8, center: .75, pose };

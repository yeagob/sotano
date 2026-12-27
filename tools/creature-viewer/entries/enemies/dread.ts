import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [8 * TX, 7 * TX, 8 * TX], pos: [0, 4 * TX, 0], color: pal('husk.panic.base'), name: 'body' },
  { size: [14 * TX, 4 * TX, 10 * TX], pos: [0, 2 * TX, 0], color: pal('husk.panic.hi') },
  { size: [6 * TX, 2 * TX, 6 * TX], pos: [0, 7 * TX, 0], color: pal('cold.rim') },
  { size: [4 * TX, 4 * TX, 0.5 * TX], pos: [0, 5 * TX, 5.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [0, 5 * TX, 5.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 5 * TX, 3 * TX], pos: [-6 * TX, 5 * TX, 0], color: pal('cold.dim'), rot: [0, 0, 0.28] },
  { size: [2 * TX, 4 * TX, 4 * TX], pos: [-9 * TX, 3 * TX, 0], color: pal('cold.rim'), rot: [0, 0, 0.35] },
  { size: [2 * TX, 5 * TX, 3 * TX], pos: [6 * TX, 5 * TX, 0], color: pal('cold.dim'), rot: [0, 0, -0.28] },
  { size: [2 * TX, 4 * TX, 4 * TX], pos: [9 * TX, 3 * TX, 0], color: pal('cold.rim'), rot: [0, 0, -0.35] },
  { size: [18 * TX, TX, 11 * TX], pos: [0, 0.5 * TX, 0], color: pal('husk.doubt.dark') },
];

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = t % 3.2;
  const warning = action && beat >= 1 && beat < 2.1;
  const pulse = warning ? (beat - 1) / 1.1 : 0;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  return warning ? 'warn' : action && beat >= 2.1 ? 'recover' : 'stand';
}

export default { id: 'dread', before, span: 3, center: .75, pose };

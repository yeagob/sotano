import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [15 * TX, 24 * TX, 7 * TX], pos: [0, 14 * TX, 0], color: pal('paper.dark'), name: 'body' },
  { size: [13 * TX, 7 * TX, 7 * TX], pos: [0, 24 * TX, TX], color: pal('paper.base') },
  { size: [7 * TX, 4 * TX, 0.5 * TX], pos: [0, 24 * TX, 4.75 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-2 * TX, 24 * TX, 5.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [2 * TX, 24 * TX, 5.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [4 * TX, 4 * TX, 5 * TX], pos: [-3 * TX, 2 * TX, 0], color: pal('husk.doubt.dark') },
  { size: [3 * TX, 5 * TX, 6 * TX], pos: [-6 * TX, 26 * TX, 0], color: pal('paper.hi') },
  { size: [4 * TX, 4 * TX, 5 * TX], pos: [3 * TX, 2 * TX, 0], color: pal('husk.doubt.dark') },
  { size: [3 * TX, 5 * TX, 6 * TX], pos: [6 * TX, 28 * TX, 0], color: pal('paper.hi') },
  { size: [4 * TX, 4 * TX, 2 * TX], pos: [-5 * TX, 6 * TX, 4 * TX], color: pal('paper.base') },
  { size: [4 * TX, 4 * TX, 2 * TX], pos: [0, 6 * TX, 4 * TX], color: pal('paper.base') },
  { size: [4 * TX, 4 * TX, 2 * TX], pos: [5 * TX, 6 * TX, 4 * TX], color: pal('paper.base') },
  { size: [4 * TX, 4 * TX, 2 * TX], pos: [-5 * TX, 11 * TX, 4 * TX], color: pal('paper.base') },
  { size: [4 * TX, 4 * TX, 2 * TX], pos: [0, 11 * TX, 4 * TX], color: pal('paper.base') },
  { size: [4 * TX, 4 * TX, 2 * TX], pos: [5 * TX, 11 * TX, 4 * TX], color: pal('paper.base') },
  { size: [4 * TX, 4 * TX, 2 * TX], pos: [-5 * TX, 16 * TX, 4 * TX], color: pal('paper.base') },
  { size: [4 * TX, 4 * TX, 2 * TX], pos: [0, 16 * TX, 4 * TX], color: pal('paper.base') },
  { size: [4 * TX, 4 * TX, 2 * TX], pos: [5 * TX, 16 * TX, 4 * TX], color: pal('ink.void') },
  { size: [4 * TX, 4 * TX, 2 * TX], pos: [10 * TX, 18 * TX, 4 * TX], color: pal('paper.hi'), rot: [0, 0, 0.25] },
  { size: [6 * TX, TX, 0.5 * TX], pos: [0, 28 * TX, TX], color: pal('paper.hi') },
];

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = t % 2.8;
  const mending = action && beat >= 1 && beat < 1.6;
  const pulse = mending ? 0.8 : 0;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  return mending ? 'mend' : 'walk';
}

export default { id: 'not-yet', before, span: 3.2, center: .85, pose };

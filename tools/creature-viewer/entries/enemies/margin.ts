import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [8 * TX, 24 * TX, 5 * TX], pos: [0, 14 * TX, 0], color: pal('paper.base'), name: 'body' },
  { size: [10 * TX, 5 * TX, 5 * TX], pos: [-TX, 27 * TX, 0], color: pal('paper.hi') },
  { size: [2 * TX, 29 * TX, 2 * TX], pos: [-4 * TX, 15 * TX, 3 * TX], color: pal('paper.dark') },
  { size: [9 * TX, 4 * TX, 6 * TX], pos: [0, 2 * TX, 0], color: pal('paper.dark') },
  { size: [4 * TX, 4 * TX, 0.5 * TX], pos: [0, 27 * TX, 2.75 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [0, 27 * TX, 3.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [5 * TX, TX, 0.5 * TX], pos: [0.5 * TX, 8 * TX, 3 * TX], color: pal('ink.line') },
  { size: [3 * TX, 2 * TX, 3 * TX], pos: [4.5 * TX, 9 * TX, 0], color: pal('paper.dark') },
  { size: [5 * TX, TX, 0.5 * TX], pos: [0.5 * TX, 12 * TX, 3 * TX], color: pal('ink.line') },
  { size: [3 * TX, 2 * TX, 3 * TX], pos: [4.5 * TX, 13 * TX, 0], color: pal('paper.dark') },
  { size: [5 * TX, TX, 0.5 * TX], pos: [0.5 * TX, 16 * TX, 3 * TX], color: pal('ink.line') },
  { size: [3 * TX, 2 * TX, 3 * TX], pos: [4.5 * TX, 17 * TX, 0], color: pal('paper.dark') },
  { size: [5 * TX, TX, 0.5 * TX], pos: [0.5 * TX, 20 * TX, 3 * TX], color: pal('ink.line') },
  { size: [3 * TX, 2 * TX, 3 * TX], pos: [4.5 * TX, 21 * TX, 0], color: pal('paper.hi') },
  { size: [TX, 21 * TX, 0.5 * TX], pos: [-2 * TX, 15 * TX, 3 * TX], color: pal('ink.line') },
];

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = (t - 0.8) % 3.09;
  const state = !action || beat < 0 || beat >= 2.85 ? 'wait' : beat <= 0.55 ? 'tell' : 'recover';
  const pulse = view.allied ? t % 3 / 6 : state === 'tell' ? beat / 0.55 : state === 'recover' ? 0.08 : 0;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  return view.allied ? 'emit' : state;
}

export default { id: 'margin', before, span: 2.9, center: 1.0, pose };

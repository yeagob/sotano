import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [36 * TX, 6 * TX, 9 * TX], pos: [0, 3 * TX, 0], color: pal('paper.dark'), name: 'body' },
  { size: [37 * TX, 2 * TX, 10 * TX], pos: [0, 7 * TX, 0], color: pal('paper.base') },
  { size: [6 * TX, 14 * TX, 6 * TX], pos: [-13 * TX, 13.5 * TX, 0], color: pal('paper.base') },
  { size: [10 * TX, 7 * TX, 7 * TX], pos: [-13 * TX, 23 * TX, 0], color: pal('paper.hi') },
  { size: [4 * TX, 4 * TX, 0.5 * TX], pos: [-13 * TX, 23 * TX, 3.75 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-13 * TX, 23 * TX, 4.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [12 * TX, 2 * TX, 8 * TX], pos: [-13 * TX, 27 * TX, 0], color: pal('paper.dark') },
  { size: [6 * TX, 22 * TX, 6 * TX], pos: [0, 17.5 * TX, 0], color: pal('paper.base') },
  { size: [10 * TX, 7 * TX, 7 * TX], pos: [0, 31 * TX, 0], color: pal('paper.hi') },
  { size: [4 * TX, 4 * TX, 0.5 * TX], pos: [0, 31 * TX, 3.75 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [0, 31 * TX, 4.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [12 * TX, 2 * TX, 8 * TX], pos: [0, 35 * TX, 0], color: pal('paper.dark') },
  { size: [6 * TX, 17 * TX, 6 * TX], pos: [13 * TX, 15 * TX, 0], color: pal('paper.base') },
  { size: [10 * TX, 7 * TX, 7 * TX], pos: [13 * TX, 26 * TX, 0], color: pal('paper.hi') },
  { size: [4 * TX, 4 * TX, 0.5 * TX], pos: [13 * TX, 26 * TX, 3.75 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [13 * TX, 26 * TX, 4.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [12 * TX, 2 * TX, 8 * TX], pos: [13 * TX, 30 * TX, 0], color: pal('paper.dark') },
];

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = (t - 0.3) % 2.55;
  const state = !action || beat < 0 || beat >= 1.1 ? 'wait' : beat < 0.54 ? 'tell' : 'volley';
  const pulse = view.allied ? t % 1.2 / 2.4 : state === 'tell' ? 1 : state === 'volley' ? beat < 0.82 ? 0.6 : 0.9 : 0;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  return view.allied ? 'emit' : state;
}

export default { id: 'tribunal', before, span: 3.5, center: 1.05, pose };

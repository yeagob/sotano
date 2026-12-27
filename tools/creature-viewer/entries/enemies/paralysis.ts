import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [7 * TX, 24 * TX, 7 * TX], pos: [0, 14 * TX, 0], color: pal('husk.doubt.base'), name: 'body' },
  { size: [10 * TX, 9 * TX, 8 * TX], pos: [0, 28 * TX, 0], color: pal('husk.doubt.hi'), name: 'head' },
  { size: [7 * TX, 4 * TX, 0.5 * TX], pos: [0, 28 * TX, 4.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-2 * TX, 28 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [2 * TX, 28 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [3 * TX, 9 * TX, 4 * TX], pos: [-5 * TX, 4 * TX, 0], color: pal('husk.doubt.dark'), rot: [0, 0, -0.7] },
  { size: [2 * TX, 17 * TX, 3 * TX], pos: [-5 * TX, 20 * TX, 2 * TX], color: pal('cold.dim') },
  { size: [2 * TX, 8 * TX, 4 * TX], pos: [-4 * TX, 33 * TX, 0], color: pal('cold.rim') },
  { size: [3 * TX, 9 * TX, 4 * TX], pos: [5 * TX, 4 * TX, 0], color: pal('husk.doubt.dark'), rot: [0, 0, 0.7] },
  { size: [2 * TX, 17 * TX, 3 * TX], pos: [5 * TX, 20 * TX, 2 * TX], color: pal('cold.dim') },
  { size: [2 * TX, 8 * TX, 4 * TX], pos: [4 * TX, 33 * TX, 0], color: pal('cold.rim') },
  { size: [12 * TX, 2 * TX, 2 * TX], pos: [0, 20 * TX, 5 * TX], color: pal('cold.rim') },
  { size: [10 * TX, 3 * TX, 4 * TX], pos: [0, 13 * TX, 3 * TX], color: pal('husk.doubt.hi') },
  { size: [9 * TX, TX, 3 * TX], pos: [0, 9 * TX, 4 * TX], color: pal('cold.rim') },
];

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = (t - 0.8) % 2.96;
  const state = !action || beat < 0 || beat >= 2.72 ? 'wait' : beat <= 0.72 ? 'tell' : 'recover';
  const pulse = view.allied ? t % 3 / 6 : state === 'tell' ? beat / 0.72 : state === 'recover' ? 0.08 : 0;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  return view.allied ? 'emit' : state;
}

export default { id: 'paralysis', before, span: 3.3, center: 1.18, pose };

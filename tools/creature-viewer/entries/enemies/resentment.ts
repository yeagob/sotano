import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [11 * TX, 9 * TX, 7 * TX], pos: [0, 5 * TX, 0], color: pal('husk.doubt.dark'), name: 'body' },
  { size: [10 * TX, 6 * TX, 6 * TX], pos: [-TX, 10 * TX, 0], color: pal('husk.doubt.base') },
  { size: [7 * TX, 4 * TX, 0.5 * TX], pos: [-TX, 10 * TX, 3.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-3 * TX, 10 * TX, 3.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [TX, 10 * TX, 3.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [10 * TX, 2 * TX, 8 * TX], pos: [0, 6 * TX, TX], color: pal('husk.doubt.hi') },
  { size: [2 * TX, 5 * TX, 3 * TX], pos: [5 * TX, 8 * TX, 0], color: pal('cold.dim'), rot: [0, 0, -0.52] },
  { size: [12 * TX, 2 * TX, 9 * TX], pos: [TX, 3.5 * TX, TX], color: pal('husk.doubt.base') },
  { size: [2 * TX, 5 * TX, 3 * TX], pos: [6 * TX, 6 * TX, 0], color: pal('cold.dim'), rot: [0, 0, -0.52] },
  { size: [14 * TX, 2 * TX, 10 * TX], pos: [2 * TX, TX, TX], color: pal('cold.dim') },
  { size: [2 * TX, 5 * TX, 3 * TX], pos: [7 * TX, 4 * TX, 0], color: pal('cold.dim'), rot: [0, 0, -0.52] },
  { size: [2 * TX, 6 * TX, 3 * TX], pos: [3 * TX, 10 * TX, 0], color: pal('cold.rim'), rot: [0, 0, -0.37] },
  { size: [3 * TX, 7 * TX, 4 * TX], pos: [-6 * TX, 4 * TX, TX], color: pal('husk.doubt.hi'), rot: [0, 0, 0.45] },
];

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = t % 3, grown = action ? Math.min(1.35, 1.2 ** (Math.floor(t / 3) % 5 / 2)) : 1;
  const state = action && !view.allied && beat >= 2.3 ? 'brood' : 'walk';
  const pulse = view.allied ? 0 : state === 'brood' ? (beat - 2.3) / 0.7 : 0.1;
  view.group.scale.set(grown * (1 + 0.35 * pulse), grown * (1 + 0.2 * pulse), grown * (1 + 0.35 * pulse));
  return state;
}

export default { id: 'resentment', before, span: 2.1, center: 0.6, pose };

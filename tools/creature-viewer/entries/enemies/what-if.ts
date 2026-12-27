import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [9 * TX, 10 * TX, 4 * TX], pos: [0, 16 * TX, 0], color: pal('paper.dark'), rot: [0, 0, 0.09], name: 'body' },
  { size: [9 * TX, 7 * TX, 5 * TX], pos: [TX, 20 * TX, TX], color: pal('paper.base'), rot: [0, 0, -0.05] },
  { size: [7 * TX, 4 * TX, 0.5 * TX], pos: [TX, 20 * TX, 3.75 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-1.5 * TX, 20 * TX, 4.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [2.5 * TX, 20 * TX, 4.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [3 * TX, 10 * TX, 4 * TX], pos: [-3 * TX, 13 * TX, TX], color: pal('paper.hi'), rot: [0, 0, -0.23] },
  { size: [3 * TX, 5 * TX, 4 * TX], pos: [-3 * TX, 7 * TX, TX], color: pal('paper.base'), rot: [0, 0, 0.39] },
  { size: [5 * TX, 3 * TX, 4 * TX], pos: [0, 4 * TX, TX], color: pal('paper.hi'), rot: [0, 0, 0.27] },
  { size: [2 * TX, 3 * TX, 4 * TX], pos: [3 * TX, 2 * TX, TX], color: pal('paper.hi') },
  { size: [3 * TX, 7 * TX, 4 * TX], pos: [2 * TX, 11 * TX, 0], color: pal('paper.base'), rot: [0, 0, 0.18] },
  { size: [3 * TX, 4 * TX, 4 * TX], pos: [3 * TX, 8 * TX, 0], color: pal('paper.dark'), rot: [0, 0, -0.15] },
  { size: [2 * TX, 3 * TX, 4 * TX], pos: [5 * TX, 5 * TX, 0], color: pal('paper.dark'), rot: [0, 0, 0.54] },
  { size: [7 * TX, 2 * TX, 5 * TX], pos: [-2 * TX, 24 * TX, 0], color: pal('paper.hi'), rot: [0, 0, 0.3] },
];

// In open space rewinds holds the previous swell while drifting, then
// starts the next ring from zero. The original allied phase has no tell.
function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = t % 2.73;
  const active = action && !view.allied;
  const marking = active && beat >= 1.8;
  const pulse = marking ? (beat - 1.8) / 0.93 : active && t >= 2.73 ? 1 : 0;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  if (marking) return t % 5.46 < 2.73 ? 'memory' : 'prediction';
  return active && t >= 2.73 && beat < 0.18 ? 'strike' : 'drift';
}

export default { id: 'what-if', before, span: 2.48, center: 0.92, pose };

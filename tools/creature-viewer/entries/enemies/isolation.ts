import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [13 * TX, 17 * TX, 9 * TX], pos: [0, 9 * TX, 0], color: pal('cold.deep'), name: 'body' },
  { size: [8 * TX, 2 * TX, 8 * TX], pos: [0, 17 * TX, 0], color: pal('cold.rim') },
  { size: [4 * TX, 4 * TX, 0.5 * TX], pos: [0, 10 * TX, 5.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [0, 10 * TX, 5.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [4 * TX, 14 * TX, 7 * TX], pos: [-6 * TX, 7 * TX, 3 * TX], color: pal('cold.dim') },
  { size: [3 * TX, 12 * TX, 3 * TX], pos: [-4 * TX, 11 * TX, 5 * TX], color: pal('cold.rim') },
  { size: [3 * TX, 2 * TX, 3 * TX], pos: [-4 * TX, 17 * TX, 5 * TX], color: pal('cold.body') },
  { size: [3 * TX, 3 * TX, 6 * TX], pos: [-7 * TX, 15 * TX, 3 * TX], color: pal('cold.rim') },
  { size: [4 * TX, 14 * TX, 7 * TX], pos: [6 * TX, 7 * TX, 3 * TX], color: pal('cold.dim') },
  { size: [3 * TX, 12 * TX, 3 * TX], pos: [4 * TX, 11 * TX, 5 * TX], color: pal('cold.rim') },
  { size: [3 * TX, 2 * TX, 3 * TX], pos: [4 * TX, 17 * TX, 5 * TX], color: pal('cold.body') },
  { size: [3 * TX, 3 * TX, 6 * TX], pos: [7 * TX, 15 * TX, 3 * TX], color: pal('cold.rim') },
  { size: [10 * TX, 6 * TX, 7 * TX], pos: [0, 3 * TX, 4 * TX], color: pal('cold.rim') },
  { size: [9 * TX, TX, 7 * TX], pos: [0, 6 * TX, 4 * TX], color: pal('cold.body') },
];

// Replay a fresh encounter with the shortest initial delay. The two tells
// precede the slowing banks and the single wall. Later fields have no swell.
function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const tell = 1.05, rest = 3.1;
  const elapsed = t % (1 + 2 * (tell + rest) + 3.3) - 1;
  const phase = elapsed < tell + rest ? elapsed : elapsed - tell - rest;
  const casting = action && !view.allied && phase >= 0 && phase < tell - 1e-9;
  const pulse = !action ? 0 : view.allied ? (t % 3) / 6 : casting ? phase / tell : 0;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  return casting ? 'ice-tell' : 'move';
}

export default { id: 'isolation', before, span: 1.96, center: 0.665, pose };

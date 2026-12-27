import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

// The original slab at 06259aad is only used by the private comparison.
const before: ModelPart[] = [
  { size: [10 * TX, 24 * TX, 7 * TX], pos: [0, 13 * TX, 0], color: pal('paper.dark'), name: 'body' },
  { size: [8 * TX, 8 * TX, 6 * TX], pos: [0, 27 * TX, 0], color: pal('paper.base') },
  { size: [6 * TX, 4 * TX, 0.5 * TX], pos: [0, 27 * TX, 3.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-1.5 * TX, 27 * TX, 3.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [1.5 * TX, 27 * TX, 3.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [14 * TX, 3 * TX, 9 * TX], pos: [0, 23 * TX, TX], color: pal('cold.rim') },
  { size: [3 * TX, 17 * TX, 8 * TX], pos: [-5 * TX, 14 * TX, TX], color: pal('cold.dim') },
  { size: [2 * TX, 16 * TX, TX], pos: [-5 * TX, 16 * TX, 5 * TX], color: pal('cold.rim') },
  { size: [3 * TX, 6 * TX, 5 * TX], pos: [-3 * TX, 3 * TX, TX], color: pal('paper.base') },
  { size: [3 * TX, 17 * TX, 8 * TX], pos: [5 * TX, 14 * TX, TX], color: pal('cold.dim') },
  { size: [2 * TX, 16 * TX, TX], pos: [5 * TX, 16 * TX, 5 * TX], color: pal('cold.rim') },
  { size: [3 * TX, 6 * TX, 5 * TX], pos: [3 * TX, 3 * TX, TX], color: pal('paper.base') },
  { size: [2 * TX, 16 * TX, 2 * TX], pos: [-2 * TX, 14 * TX, 4 * TX], color: pal('paper.base') },
  { size: [2 * TX, 10 * TX, 2 * TX], pos: [TX, 17 * TX, 4 * TX], color: pal('paper.base') },
  { size: [14 * TX, 2 * TX, 10 * TX], pos: [0, TX, 0], color: pal('cold.rim') },
  { size: [6 * TX, TX, 0.5 * TX], pos: [0, 30 * TX, 3.25 * TX], color: pal('paper.hi') },
];

// Preview the opening approach for id % 3 === 0. Both fields are queued
// on the tell and overlap during the same 2.9 s recovery (numb-circle).
function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const approach = 0.8, tell = 0.83, rest = 2.9;
  const beat = t % (approach + tell + rest);
  const elapsed = beat - approach - tell;
  const state = !action || view.allied || beat < approach ? 'walk' : elapsed < 0 ? 'tell'
    : elapsed < 0.6 ? 'inner' : elapsed < 0.6 + 1.05 ? 'outer' : 'rest';
  const pulse = state === 'walk' ? 0 : state === 'tell' ? (beat - approach) / tell : 0.08;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  return state;
}

export default { id: 'numbness', before, span: 2.95, center: 15.5 / 16, pose };

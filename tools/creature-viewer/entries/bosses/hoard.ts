import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { beats, live, type View } from './resistance';

// Original pile at 5a9ad3c. Kept only in the comparison viewer.
const before: ModelPart[] = [
  { size: [22 * TX, 20 * TX, 22 * TX], pos: [0, 10 * TX, 0], color: pal('husk.doubt.dark'), name: 'body' },
  { size: [14 * TX, 14 * TX, 14 * TX], pos: [0, 24 * TX, 0], color: pal('husk.doubt.base') },
  { size: [6 * TX, 4 * TX, 6 * TX], pos: [-6 * TX, 4 * TX, 7 * TX], color: pal('mat.crate.dark') },
  { size: [6 * TX, 4 * TX, 6 * TX], pos: [6 * TX, 4 * TX, 7 * TX], color: pal('mat.crate.base') },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [-2 * TX, 22 * TX, 7.25 * TX], color: pal('cold.white'), glow: true, name: 'core' },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [2 * TX, 22 * TX, 7.25 * TX], color: pal('cold.white'), glow: true, name: 'core' },
];

// Phase two's standalone inhale (0.6 s warning, 2 s pull, 0.35 s recovery).
function pose(view: View, t: number, action: boolean) {
  const beat = t % 3, act = beat - 0.65;
  const state = beats(view, beat, action, 0.6, 2, 0.5 + 0.3 * Math.sin(act * 6), 0.05);
  return { ...live(view, state), stage: 1, move: 1, act: Math.max(0, act) };
}

export default { id: 'hoard', before, span: 3.5, center: 15.5 / 16, pose };

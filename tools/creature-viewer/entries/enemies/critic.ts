import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [10 * TX, 3 * TX, 7 * TX], pos: [0, 1.5 * TX, 0], color: pal('paper.dark') },
  { size: [4 * TX, 14 * TX, 4 * TX], pos: [0, 10 * TX, 0], color: pal('paper.base') },
  { size: [8 * TX, 2 * TX, 5 * TX], pos: [0, 16 * TX, 0], color: pal('paper.dark') },
  { size: [10 * TX, 2 * TX, 7 * TX], pos: [-TX, 18 * TX, 0], color: pal('paper.hi'), rot: [0, 0, -0.06] },
  { size: [10 * TX, 2 * TX, 7 * TX], pos: [TX, 20 * TX, 0], color: pal('paper.base'), rot: [0, 0, 0.06] },
  { size: [10 * TX, 2 * TX, 7 * TX], pos: [-TX, 22 * TX, 0], color: pal('paper.hi'), rot: [0, 0, -0.06] },
  { size: [TX, 7 * TX, TX], pos: [0, 20 * TX, 4 * TX], color: pal('ink.line') },
  { size: [9 * TX, 7 * TX, 5 * TX], pos: [0, 26 * TX, 0], color: pal('paper.hi'), name: 'head' },
  { size: [7 * TX, 4 * TX, 0.5 * TX], pos: [0, 0, 2.75 * TX], color: pal('ink.void'), parent: 'head' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-2 * TX, 0, 3.25 * TX], color: pal('cold.white'), glow: true, name: 'tell', parent: 'head' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [2 * TX, 0, 3.25 * TX], color: pal('cold.white'), glow: true, name: 'tell', parent: 'head' },
  { size: [4 * TX, TX, TX], pos: [-2 * TX, 28 * TX, 3.5 * TX], color: pal('ink.line'), rot: [0, 0, -0.23] },
  { size: [4 * TX, TX, TX], pos: [2 * TX, 28 * TX, 3.5 * TX], color: pal('ink.line'), rot: [0, 0, 0.23] },
  { size: [11 * TX, 2 * TX, 6 * TX], pos: [0, 30 * TX, 0], color: pal('paper.dark') },
  { size: [2 * TX, 12 * TX, 2 * TX], pos: [4 * TX, 18 * TX, 6 * TX], color: pal('ink.line'), rot: [0, 0, -0.55], name: 'point' },
  { size: [2 * TX, 2 * TX, 2 * TX], pos: [TX, 13 * TX, 6 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [4 * TX, 6 * TX, 2 * TX], pos: [6 * TX, 22 * TX, 5 * TX], color: pal('cold.dim'), rot: [0, 0, -0.55] },
  { size: [3 * TX, 4 * TX, 2 * TX], pos: [7 * TX, 24 * TX, 5 * TX], color: pal('cold.body'), rot: [0, 0, -0.55] },
];

// The hostile verdict phrase opens with an orbit, winds up for 0.62 s,
// fires at full scale, then holds a small pulse for two seconds.
function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  // An ally instead uses the original ranged wind-up and 2.4 s cooldown.
  const windup = view.allied ? 0.6 : 0.62;
  const start = view.allied ? 0 : 0.1;
  const beat = (t - start) % (view.allied ? 3 : 2.86);
  const state = !action || beat < 0 || (!view.allied && beat >= 2.62) ? 'orbit'
    : beat <= windup + 1e-9 ? 'tell' : view.allied ? 'strafe' : 'recover';
  const pulse = state === 'tell' ? Math.min(1, beat / windup)
    : action && !view.allied && beat >= 0 ? 0.08 : 0;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  return { state: view.allied && state === 'tell' ? 'windup' : state, pulse, speed: state === 'orbit' || state === 'strafe' ? 0.9 : 0 };
}

export default { id: 'critic', before, span: 2.85, center: 1.08, pose };

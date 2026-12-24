import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [12 * TX, 5 * TX, 6 * TX], pos: [0, 3 * TX, 0], color: pal('husk.doubt.dark'), name: 'body' },
  { size: [14 * TX, 2 * TX, 9 * TX], pos: [0, TX, TX], color: pal('cold.dim') },
  { size: [7 * TX, 4 * TX, 0.5 * TX], pos: [-TX, 3.75 * TX, 3.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-3 * TX, 3.75 * TX, 3.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [TX, 3.75 * TX, 3.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [14 * TX, 3 * TX, 9 * TX], pos: [-0.5 * TX, 7 * TX, TX], color: pal('husk.doubt.hi'), rot: [0, 0, -0.15] },
  { size: [9 * TX, TX, 6 * TX], pos: [-TX, 9 * TX, 0], color: pal('cold.rim'), rot: [0, 0, -0.15] },
  { size: [2 * TX, 4 * TX, 6 * TX], pos: [6 * TX, 3.5 * TX, TX], color: pal('husk.doubt.hi') },
];

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = t % 2.7;
  const state = !action || beat >= 0.85 ? 'peek' : beat < 0.55 ? 'emerge' : 'aim';
  const pulse = state === 'peek' ? 0.5 : state === 'emerge' ? 0.2 : (beat - 0.55) / 0.3;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  view.group.position.y = state === 'emerge' ? Math.max(0, 5.5 * beat - 13 * beat * beat) : 0;
  return { state, pulse };
}

export default { id: 'avoidance', before, span: 1.75, center: 0.35, pose };

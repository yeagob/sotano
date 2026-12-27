import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [7 * TX, 6 * TX, 6 * TX], pos: [0, 6 * TX, 0], color: pal('husk.panic.base'), name: 'body' },
  { size: [6 * TX, 4 * TX, 0.5 * TX], pos: [0, 6 * TX, 3.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-1.5 * TX, 6 * TX, 3.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [1.5 * TX, 6 * TX, 3.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 6 * TX, 3 * TX], pos: [-4 * TX, 3.5 * TX, 0], color: pal('husk.panic.hi'), rot: [0, 0, 0.62], name: 'legL' },
  { size: [4 * TX, 2 * TX, 4 * TX], pos: [-4 * TX, TX, TX], color: pal('cold.dim') },
  { size: [3 * TX, TX, 3 * TX], pos: [-2 * TX, 9 * TX, 0], color: pal('cold.rim'), rot: [0, 0, -0.42] },
  { size: [2 * TX, 6 * TX, 3 * TX], pos: [4 * TX, 3.5 * TX, 0], color: pal('husk.panic.hi'), rot: [0, 0, -0.62], name: 'legR' },
  { size: [4 * TX, 2 * TX, 4 * TX], pos: [4 * TX, TX, TX], color: pal('cold.dim') },
  { size: [3 * TX, TX, 3 * TX], pos: [2 * TX, 9 * TX, 0], color: pal('cold.rim'), rot: [0, 0, 0.42] },
];

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = t % 2.6;
  const state = !action || beat < 0.1 || beat >= 1.52 ? 'wait' : beat < 0.7 ? 'marked' : 'air';
  const pulse = state === 'marked' ? (beat - 0.1) / 0.6 : 0;
  const swing = state === 'air' ? 0.5 * Math.sin(t * 9) : 0;
  const air = (beat - 0.7) / 0.82;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  view.group.position.y = state === 'air' ? air * (1 - air) * 1.4 : 0;
  for (const leg of view.parts.get('legL') ?? []) leg.rotation.x = swing;
  for (const leg of view.parts.get('legR') ?? []) leg.rotation.x = -swing;
  return { state, pulse };
}

export default { id: 'impulse', before, span: 1.8, center: 0.5, pose };

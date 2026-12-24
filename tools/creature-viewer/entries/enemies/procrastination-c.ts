import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [6 * TX, 6 * TX, 6 * TX], pos: [0, 3 * TX, 0], color: pal('husk.doubt.hi'), rot: [0, 0, -0.12] },
  { size: [7 * TX, TX, 7 * TX], pos: [0, 5.5 * TX, 0], color: pal('mat.crate.dark'), rot: [0, 0, -0.12] },
  { size: [TX, 6 * TX, 0.5 * TX], pos: [-1.5 * TX, 3 * TX, 3.75 * TX], color: pal('mat.crate.base'), rot: [0, 0, 0.12] },
  { size: [6 * TX, 4 * TX, 0.5 * TX], pos: [0.25 * TX, 2.75 * TX, 4.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-1.25 * TX, 2.75 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [1.75 * TX, 2.75 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 3 * TX], pos: [-2 * TX, 7 * TX, 0], color: pal('cold.dim'), rot: [0, 0, 0.4] },
  { size: [2 * TX, 2 * TX, 3 * TX], pos: [-2 * TX, 0, 0], color: pal('husk.doubt.hi'), rot: [0, 0, 1], name: 'legL' },
  { size: [2 * TX, 2 * TX, 3 * TX], pos: [2 * TX, 0, 0], color: pal('husk.doubt.hi'), rot: [0, 0, 1], name: 'legR' },
];

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = t % 2.4;
  const state = !action || beat < 0.1 || beat >= 2.11 ? 'walk' : beat < 0.46 ? 'tell' : beat < 0.96 ? 'run' : 'rest';
  const pulse = state === 'tell' ? (beat - 0.1) / 0.36 : state === 'run' ? 0.35 : 0;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  const swing = action && state !== 'tell' ? Math.sin(t * 9) * 0.45 : 0;
  for (const leg of view.parts.get('legL') ?? []) leg.rotation.x = swing;
  for (const leg of view.parts.get('legR') ?? []) leg.rotation.x = -swing;
  return { state, pulse, speed: state === 'run' ? 2.4 : state === 'walk' ? 0.9 : 0 };
}

export default { id: 'procrastination-c', before, span: 1.4, center: 0.3, pose };

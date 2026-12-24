import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [8 * TX, 8 * TX, 7 * TX], pos: [0, 13 * TX, 0], color: pal('husk.doubt.hi'), name: 'body' },
  { size: [6 * TX, TX, 5 * TX], pos: [0, 17 * TX, 0], color: pal('cold.rim') },
  { size: [10 * TX, 4 * TX, 6 * TX], pos: [0, 7 * TX, 0], color: pal('husk.doubt.dark') },
  { size: [7 * TX, 4 * TX, 0.5 * TX], pos: [0, 12 * TX, 3.75 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-2 * TX, 12 * TX, 4.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [2 * TX, 12 * TX, 4.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 5 * TX, 3 * TX], pos: [-3 * TX, 4 * TX, 0], color: pal('cold.dim'), rot: [0, 0, 0.4] },
  { size: [3 * TX, 4 * TX, 5 * TX], pos: [-3 * TX, 2 * TX, 0], color: pal('husk.doubt.hi') },
  { size: [2 * TX, 5 * TX, 3 * TX], pos: [3 * TX, 4 * TX, 0], color: pal('cold.dim'), rot: [0, 0, -0.4] },
  { size: [3 * TX, 4 * TX, 5 * TX], pos: [3 * TX, 2 * TX, 0], color: pal('husk.doubt.hi') },
  { size: [10 * TX, 2 * TX, 2 * TX], pos: [0, 17 * TX, 4 * TX], color: pal('husk.doubt.base') },
  { size: [6 * TX, TX, TX], pos: [0, TX, 3 * TX], color: pal('cold.dim') },
];

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = t % 3;
  const state = !action || beat < 1 || beat >= 2.45 ? 'walk' : beat < 1.62 ? 'tell' : 'run';
  const pulse = state === 'walk' ? 0.12 : state === 'tell' ? (beat - 1) / 0.62 : 1;
  const swing = Math.sin(t * 9) * (state === 'run' ? 0.5 : state === 'tell' ? 0.11 : 0.29);
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  for (const leg of view.parts.get('legL') ?? []) leg.rotation.x = swing;
  for (const leg of view.parts.get('legR') ?? []) leg.rotation.x = -swing;
  return state;
}

export default { id: 'autopilot', before, span: 2.1, center: 0.58, pose };

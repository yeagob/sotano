import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [16 * TX, 4 * TX, 8 * TX], pos: [0, 2 * TX, 0], color: pal('cold.deep'), name: 'body' },
  { size: [9 * TX, 5 * TX, 7 * TX], pos: [-4 * TX, 5 * TX, 0], color: pal('cold.dim') },
  { size: [9 * TX, 3 * TX, 6 * TX], pos: [-2 * TX, 8 * TX, 0], color: pal('cold.rim') },
  { size: [7 * TX, 2 * TX, 6 * TX], pos: [2 * TX, 9 * TX, 0], color: pal('cold.body') },
  { size: [3 * TX, 3 * TX, 6 * TX], pos: [5 * TX, 7 * TX, 0], color: pal('cold.rim') },
  { size: [7 * TX, 4 * TX, 0.5 * TX], pos: [-2 * TX, 4.5 * TX, 4.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-4 * TX, 4.5 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [0, 4.5 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [4 * TX, 2 * TX, 6 * TX], pos: [7 * TX, 3 * TX, 0], color: pal('cold.dim') },
  { size: [9 * TX, TX, TX], pos: [-5 * TX, TX, 4.5 * TX], color: pal('cold.rim') },
];

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = (t - 0.8) % 3.19;
  const state = view.allied || !action || beat < 0 || beat >= 2.95 ? 'wade' : beat <= 1.15 ? 'tell' : 'recover';
  const pulse = state === 'tell' ? beat / 1.15 : state === 'recover' ? 0.08 : 0;
  const swing = state === 'wade' ? 0.065 * Math.sin(t * 9) : 0;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  for (const arm of view.parts.get('armL') ?? []) arm.rotation.x = -swing;
  for (const arm of view.parts.get('armR') ?? []) arm.rotation.x = swing;
  return state;
}

export default { id: 'undertow', before, span: 2.0, center: 0.45, pose };

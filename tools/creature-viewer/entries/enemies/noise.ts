import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [6 * TX, 4 * TX, 5 * TX], pos: [0, 2 * TX, 0], color: pal('husk.doubt.hi') },
  { size: [6 * TX, 4 * TX, 0.5 * TX], pos: [0, 2 * TX, 2.75 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-1.5 * TX, 2 * TX, 3.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [1.5 * TX, 2 * TX, 3.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [TX, 3 * TX, 3 * TX], pos: [-4 * TX, 2 * TX, 0], color: pal('cold.dim') },
  { size: [TX, 5 * TX, 3 * TX], pos: [-5 * TX, TX, 0], color: pal('cold.rim') },
  { size: [TX, 2 * TX, 3 * TX], pos: [-6 * TX, 3 * TX, 0], color: pal('cold.dim') },
  { size: [TX, 3 * TX, 3 * TX], pos: [4 * TX, 2 * TX, 0], color: pal('cold.dim') },
  { size: [TX, 5 * TX, 3 * TX], pos: [5 * TX, 3 * TX, 0], color: pal('cold.rim') },
  { size: [TX, 2 * TX, 3 * TX], pos: [6 * TX, TX, 0], color: pal('cold.dim') },
];

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = (t - 0.8) % 3;
  const state = !action || beat < 0 || beat >= 2.76 ? 'flit' : beat <= 0.48 ? 'tell' : beat < 0.96 ? 'dart' : 'recover';
  const pulse = state === 'tell' ? 0.25 + 0.75 * Math.abs(Math.sin(beat / 0.48 * Math.PI * 2)) : state === 'dart' ? 1 : state === 'recover' ? 0.08 : 0;
  const swing = state === 'dart' || state === 'flit' ? 0.3 * Math.sin(t * 9) : 0;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  for (const arm of view.parts.get('armL') ?? []) arm.rotation.x = -swing;
  for (const arm of view.parts.get('armR') ?? []) arm.rotation.x = swing;
  return state;
}

export default { id: 'noise', before, span: 1.4, center: 0.2, pose };

import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [9 * TX, 6 * TX, 6 * TX], pos: [0, 3 * TX, 0], color: pal('husk.doubt.dark') },
  { size: [8 * TX, 7 * TX, 6 * TX], pos: [-TX, 8 * TX, 0], color: pal('husk.doubt.base') },
  { size: [9 * TX, 7 * TX, 7 * TX], pos: [0.5 * TX, 14 * TX, 0], color: pal('husk.doubt.hi'), rot: [0, 0, -0.09], name: 'head' },
  { size: [9 * TX, TX, 7 * TX], pos: [TX, 17.5 * TX, 0], color: pal('cold.rim'), rot: [0, 0, -0.09] },
  { size: [7 * TX, 4 * TX, 0.5 * TX], pos: [0, 0, 4.25 * TX], color: pal('ink.void'), rot: [0, 0, 0.09], parent: 'head' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-2.5 * TX, -0.25 * TX, 4.75 * TX], color: pal('cold.white'), rot: [0, 0, 0.09], glow: true, name: 'tell', parent: 'head' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [1.5 * TX, 0.25 * TX, 4.75 * TX], color: pal('cold.white'), rot: [0, 0, 0.09], glow: true, name: 'tell', parent: 'head' },
  { size: [2 * TX, 6 * TX, 3 * TX], pos: [-5 * TX, 9 * TX, 2 * TX], color: pal('husk.doubt.base'), rot: [0, 0, 0.3], name: 'armL' },
  { size: [6 * TX, 2 * TX, 2 * TX], pos: [-2.5 * TX, 8 * TX, 3 * TX], color: pal('cold.dim'), rot: [0, 0, -0.43] },
  { size: [2 * TX, 6 * TX, 3 * TX], pos: [5 * TX, 9 * TX, 2 * TX], color: pal('husk.doubt.base'), rot: [0, 0, -0.3], name: 'armR' },
  { size: [6 * TX, 2 * TX, 2 * TX], pos: [2.5 * TX, 8 * TX, 5 * TX], color: pal('cold.dim'), rot: [0, 0, 0.43] },
  { size: [2 * TX, 2 * TX, 2 * TX], pos: [-3 * TX, 22 * TX, 0], color: pal('cold.rim') },
  { size: [7 * TX, 2 * TX, 2 * TX], pos: [-0.5 * TX, 23.5 * TX, 0], color: pal('cold.rim') },
  { size: [2 * TX, 4 * TX, 2 * TX], pos: [2.5 * TX, 21 * TX, 0], color: pal('cold.rim') },
  { size: [3 * TX, 2 * TX, 2 * TX], pos: [TX, 19.5 * TX, 0], color: pal('cold.rim') },
];

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = t % 2.95;
  const state = !action || beat >= 2.61 ? 'move' : beat < 0.44 ? 'flinch' : beat < 1.16 ? 'decide' : beat < 1.76 ? 'commit' : beat < 2.61 ? 'recover' : 'move';
  const pulse = state === 'decide' ? (beat - 0.44) / 0.72 : 0;
  const swing = state === 'move' || state === 'commit' ? 0.3 * Math.sin(t * 9) : 0;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  for (const arm of view.parts.get('armL') ?? []) arm.rotation.x = -swing;
  for (const arm of view.parts.get('armR') ?? []) arm.rotation.x = swing;
  return { state, pulse };
}

export default { id: 'doubt', before, span: 2.9, center: 0.74, pose };

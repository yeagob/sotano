import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [12 * TX, 8 * TX, 10 * TX], pos: [0, 6 * TX, 0], color: pal('husk.panic.hi'), name: 'body' },
  { size: [8 * TX, 4 * TX, 6 * TX], pos: [0, 10 * TX, 0], color: pal('husk.panic.base') },
  { size: [12 * TX, 2 * TX, 4 * TX], pos: [0, 5 * TX, 4 * TX], color: pal('cold.dim') },
  { size: [4 * TX, 4 * TX, 0.5 * TX], pos: [0, 8 * TX, 6.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [0, 8 * TX, 6.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [3 * TX, 3 * TX, 6 * TX], pos: [-5 * TX, 1.5 * TX, 0], color: pal('husk.panic.base'), rot: [0, 0, -0.06], name: 'legL' },
  { size: [4 * TX, 5 * TX, 4 * TX], pos: [-5 * TX, 9 * TX, 4 * TX], color: pal('husk.doubt.hi'), rot: [0, 0, -0.44] },
  { size: [6 * TX, 2 * TX, 3 * TX], pos: [-4 * TX, 11 * TX, 5 * TX], color: pal('cold.rim'), rot: [0, 0, -0.36] },
  { size: [3 * TX, 3 * TX, 6 * TX], pos: [5 * TX, 1.5 * TX, 0], color: pal('husk.panic.base'), rot: [0, 0, 0.06], name: 'legR' },
  { size: [4 * TX, 5 * TX, 4 * TX], pos: [5 * TX, 9 * TX, 4 * TX], color: pal('husk.doubt.hi'), rot: [0, 0, 0.44] },
  { size: [6 * TX, 2 * TX, 3 * TX], pos: [4 * TX, 11 * TX, 5 * TX], color: pal('cold.rim'), rot: [0, 0, 0.36] },
];

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = t % 3.4;
  const swelling = action && beat >= 1.4 && beat < 2.1;
  const pulse = swelling ? (beat - 1.4) / 0.7 : 0;
  const swing = action && beat < 1.4 ? 0.5 * Math.sin(t * 9) : 0;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  for (const leg of view.parts.get('legL') ?? []) leg.rotation.x = swing;
  for (const leg of view.parts.get('legR') ?? []) leg.rotation.x = -swing;
  return swelling ? 'aim' : action && beat >= 2.1 ? 'recover' : 'walk';
}

export default { id: 'reactivity', before, span: 2.4, center: .5, pose };

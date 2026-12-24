import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [8 * TX, 15 * TX, 5 * TX], pos: [0, 9 * TX, -1.5 * TX], color: pal('husk.doubt.dark'), name: 'body' },
  { size: [10 * TX, 5 * TX, 7 * TX], pos: [0, 15 * TX, 0], color: pal('husk.doubt.hi') },
  { size: [7 * TX, 4 * TX, 0.5 * TX], pos: [0, 15 * TX, 3.75 * TX], color: pal('ink.void'), inlay: true },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-2 * TX, 15 * TX, 4.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [2 * TX, 15 * TX, 4.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [6.5 * TX, 9 * TX, 2.5 * TX], pos: [0, 7 * TX, 2 * TX], color: pal('ink.void') },
  { size: [2 * TX, 10 * TX, 2.5 * TX], pos: [-4 * TX, 7 * TX, 3 * TX], color: pal('cold.dim'), rot: [0, 0, 0.15], name: 'armL' },
  { size: [2 * TX, 4 * TX, 2.5 * TX], pos: [-5 * TX, 10.5 * TX, 3.5 * TX], color: pal('cold.rim'), rot: [0, 0, 0.45] },
  { size: [2 * TX, 10 * TX, 2.5 * TX], pos: [4 * TX, 7 * TX, 3 * TX], color: pal('cold.dim'), rot: [0, 0, -0.15], name: 'armR' },
  { size: [2 * TX, 4 * TX, 2.5 * TX], pos: [5 * TX, 10.5 * TX, 3.5 * TX], color: pal('cold.rim'), rot: [0, 0, -0.45] },
  { size: [7 * TX, 3 * TX, 6 * TX], pos: [0, 2 * TX, TX], color: pal('husk.doubt.hi') },
  { size: [5 * TX, TX, 0.5 * TX], pos: [0, 3 * TX, 4.25 * TX], color: pal('cold.rim') },
];

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const act = action ? t % 3.2 : 0;
  const pulse = 0.2 + 0.2 * Math.sin(act * 3);
  const swing = action ? 0.3 * Math.sin(t * 9) : 0;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  for (const arm of view.parts.get('armL') ?? []) arm.rotation.x = -swing;
  for (const arm of view.parts.get('armR') ?? []) arm.rotation.x = swing;
  return { state: action ? 'inhale' : 'hover', pulse: action ? pulse : 0, act };
}

export default { id: 'craving', before, span: 2.2, center: 0.62, pose };

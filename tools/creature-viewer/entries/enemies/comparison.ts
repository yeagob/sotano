import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [12 * TX, 6 * TX, 7 * TX], pos: [0, 3 * TX, 0], color: pal('mat.obsidian.dark'), name: 'body' },
  { size: [5 * TX, 18 * TX, 6 * TX], pos: [-3 * TX, 11 * TX, 0], color: pal('mat.obsidian.hi') },
  { size: [6 * TX, TX, 7 * TX], pos: [-3 * TX, 20 * TX, 0], color: pal('cold.dim') },
  { size: [4 * TX, 4 * TX, 0.5 * TX], pos: [-3 * TX, 17 * TX, 3.75 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-3 * TX, 17 * TX, 4.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [3 * TX, TX, 0.5 * TX], pos: [-4 * TX, 5 * TX, 3.5 * TX], color: pal('cold.dim') },
  { size: [3 * TX, TX, 0.5 * TX], pos: [-4 * TX, 10 * TX, 3.5 * TX], color: pal('cold.dim') },
  { size: [5 * TX, 30 * TX, 6 * TX], pos: [3 * TX, 17 * TX, 0], color: pal('mat.obsidian.hi') },
  { size: [6 * TX, TX, 7 * TX], pos: [3 * TX, 32 * TX, 0], color: pal('cold.dim') },
  { size: [4 * TX, 4 * TX, 0.5 * TX], pos: [3 * TX, 29 * TX, 3.75 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [3 * TX, 29 * TX, 4.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [3 * TX, TX, 0.5 * TX], pos: [4 * TX, 5 * TX, 3.5 * TX], color: pal('cold.dim') },
  { size: [3 * TX, TX, 0.5 * TX], pos: [4 * TX, 10 * TX, 3.5 * TX], color: pal('cold.dim') },
  { size: [3 * TX, TX, 0.5 * TX], pos: [4 * TX, 15 * TX, 3.5 * TX], color: pal('cold.dim') },
  { size: [3 * TX, TX, 0.5 * TX], pos: [4 * TX, 20 * TX, 3.5 * TX], color: pal('cold.dim') },
  { size: [3 * TX, TX, 0.5 * TX], pos: [4 * TX, 25 * TX, 3.5 * TX], color: pal('cold.dim') },
];

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = t % 2.6;
  const aiming = action && beat >= 1 && beat < 1.64;
  const pulse = aiming ? (beat - 1) / 0.64 : 0;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  return aiming ? 'aim' : action && beat >= 1.64 ? 'recover' : 'orbit';
}

export default { id: 'comparison', before, span: 3.6, center: 1.05, pose };

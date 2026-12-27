import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [17 * TX, 4 * TX, 8 * TX], pos: [0, 5 * TX, 0], color: pal('husk.doubt.hi'), name: 'body' },
  { size: [9 * TX, 3 * TX, 6 * TX], pos: [-2 * TX, 7 * TX, 0], color: pal('cold.dim') },
  { size: [21 * TX, 3 * TX, 7 * TX], pos: [0, 3 * TX, 0], color: pal('husk.doubt.base') },
  { size: [7 * TX, 4 * TX, 0.5 * TX], pos: [0, 4 * TX, 4.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-2 * TX, 4 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [2 * TX, 4 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 2 * TX], pos: [-7 * TX, TX, TX], color: pal('cold.rim') },
  { size: [2 * TX, 2 * TX, 2 * TX], pos: [-3 * TX, 0, TX], color: pal('cold.rim') },
  { size: [2 * TX, 2 * TX, 2 * TX], pos: [4 * TX, TX, TX], color: pal('cold.rim') },
  { size: [2 * TX, 2 * TX, 2 * TX], pos: [8 * TX, -TX, TX], color: pal('cold.rim') },
];

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = t % 3;
  const raining = action && beat >= 1 && beat < 1.82;
  const pulse = raining ? (beat - 1) / 0.82 : 0;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  return raining ? 'gather' : 'hover';
}

export default { id: 'gloom', before, span: 2.7, center: 0.3, pose };

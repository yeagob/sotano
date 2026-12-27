import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [9 * TX, 5 * TX, 6 * TX], pos: [-TX, 2.5 * TX, 0], color: pal('husk.doubt.base') },
  { size: [10 * TX, TX, 7 * TX], pos: [-TX, 4.5 * TX, 0], color: pal('mat.crate.dark') },
  { size: [TX, 5 * TX, 0.5 * TX], pos: [-3.25 * TX, 2.5 * TX, 3.75 * TX], color: pal('mat.crate.base') },
  { size: [9 * TX, 5 * TX, 6 * TX], pos: [TX, 7.5 * TX, 0], color: pal('husk.doubt.dark'), rot: [0, 0, -0.05] },
  { size: [10 * TX, TX, 7 * TX], pos: [TX, 9.5 * TX, 0], color: pal('mat.crate.dark'), rot: [0, 0, -0.05] },
  { size: [TX, 5 * TX, 0.5 * TX], pos: [-1.25 * TX, 7.5 * TX, 3.75 * TX], color: pal('mat.crate.base'), rot: [0, 0, 0.05] },
  { size: [8 * TX, 5 * TX, 6 * TX], pos: [-0.5 * TX, 12 * TX, 0], color: pal('husk.doubt.base'), rot: [0, 0, 0.13] },
  { size: [9 * TX, TX, 7 * TX], pos: [-0.5 * TX, 14 * TX, 0], color: pal('mat.crate.dark'), rot: [0, 0, 0.13] },
  { size: [TX, 5 * TX, 0.5 * TX], pos: [-2.5 * TX, 12 * TX, 3.75 * TX], color: pal('mat.crate.base'), rot: [0, 0, -0.13] },
  { size: [6 * TX, 4 * TX, 0.5 * TX], pos: [-0.5 * TX, 11.5 * TX, 4.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-2 * TX, 11.5 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [TX, 11.5 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [5 * TX, 1.5 * TX, TX], pos: [TX, 14.5 * TX, 4 * TX], color: pal('cold.dim'), rot: [0, 0, 0.13] },
];

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = t % 2.9;
  const state = !action || beat < 0.1 || beat >= 2.69 ? 'walk' : beat < 0.8 ? 'tell' : beat < 1.34 ? 'run' : 'rest';
  const pulse = state === 'tell' ? (beat - 0.1) / 0.7 : state === 'run' ? 0.35 : 0;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  return { state, pulse, speed: state === 'run' ? 2.4 : state === 'walk' ? 0.9 : 0 };
}

export default { id: 'procrastination', before, span: 2.3, center: 0.58, pose };

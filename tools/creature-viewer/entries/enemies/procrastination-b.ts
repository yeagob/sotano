import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [7 * TX, 5 * TX, 6 * TX], pos: [0, 2.5 * TX, 0], color: pal('husk.doubt.base') },
  { size: [8 * TX, TX, 7 * TX], pos: [0, 4.5 * TX, 0], color: pal('mat.crate.dark') },
  { size: [TX, 5 * TX, 0.5 * TX], pos: [-1.75 * TX, 2.5 * TX, 3.75 * TX], color: pal('mat.crate.base') },
  { size: [7 * TX, 5 * TX, 6 * TX], pos: [-TX, 7.5 * TX, 0], color: pal('husk.doubt.hi'), rot: [0, 0, 0.14] },
  { size: [8 * TX, TX, 7 * TX], pos: [-TX, 9.5 * TX, 0], color: pal('mat.crate.dark'), rot: [0, 0, 0.14] },
  { size: [TX, 5 * TX, 0.5 * TX], pos: [-2.75 * TX, 7.5 * TX, 3.75 * TX], color: pal('mat.crate.base'), rot: [0, 0, -0.14] },
  { size: [6 * TX, 4 * TX, 0.5 * TX], pos: [-TX, 7 * TX, 4.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-2.5 * TX, 7 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [0.5 * TX, 7 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 3 * TX, 2 * TX], pos: [2.5 * TX, 6 * TX, 2 * TX], color: pal('cold.dim'), rot: [0, 0, -0.4] },
];

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = t % 2.3;
  const state = !action || beat < 0.1 || beat >= 1.99 ? 'walk' : beat < 0.58 ? 'tell' : beat < 1.09 ? 'run' : 'rest';
  const pulse = state === 'tell' ? (beat - 0.1) / 0.48 : state === 'run' ? 0.35 : 0;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  view.group.position.y = state === 'run' ? Math.max(0, 4 * 0.25 * ((beat - 0.58) / 0.51) * (1 - (beat - 0.58) / 0.51)) : 0;
  return { state, pulse, speed: state === 'run' ? 2.4 : state === 'walk' ? 0.9 : 0 };
}

export default { id: 'procrastination-b', before, span: 1.8, center: 0.4, pose };

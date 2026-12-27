import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [13 * TX, 8 * TX, 6 * TX], pos: [-TX, 4 * TX, 0], color: pal('husk.doubt.base'), name: 'body' },
  { size: [14 * TX, TX, 7 * TX], pos: [-TX, 7 * TX, 0], color: pal('mat.crate.dark') },
  { size: [TX, 8 * TX, 0.5 * TX], pos: [-4.25 * TX, 4 * TX, 3.75 * TX], color: pal('mat.crate.base') },
  { size: [14 * TX, 6 * TX, 6 * TX], pos: [TX, 11 * TX, 0], color: pal('husk.doubt.dark'), rot: [0, 0, 0.02] },
  { size: [15 * TX, TX, 7 * TX], pos: [TX, 13.5 * TX, 0], color: pal('mat.crate.dark'), rot: [0, 0, 0.02] },
  { size: [TX, 6 * TX, 0.5 * TX], pos: [-2.5 * TX, 11 * TX, 3.75 * TX], color: pal('mat.crate.base'), rot: [0, 0, -0.02] },
  { size: [9 * TX, 6 * TX, 6 * TX], pos: [4 * TX, 17 * TX, 0], color: pal('husk.doubt.base'), rot: [0, 0, -0.14] },
  { size: [10 * TX, TX, 7 * TX], pos: [4 * TX, 19.5 * TX, 0], color: pal('mat.crate.dark'), rot: [0, 0, -0.14] },
  { size: [TX, 6 * TX, 0.5 * TX], pos: [1.75 * TX, 17 * TX, 3.75 * TX], color: pal('mat.crate.base'), rot: [0, 0, 0.14] },
  { size: [8 * TX, 6 * TX, 6 * TX], pos: [5 * TX, 23 * TX, 0], color: pal('mat.crate.dark'), rot: [0, 0, -0.1] },
  { size: [9 * TX, TX, 7 * TX], pos: [5 * TX, 25.5 * TX, 0], color: pal('mat.crate.dark'), rot: [0, 0, -0.1] },
  { size: [TX, 6 * TX, 0.5 * TX], pos: [3 * TX, 23 * TX, 3.75 * TX], color: pal('mat.crate.base'), rot: [0, 0, 0.1] },
  { size: [6 * TX, 6 * TX, 6 * TX], pos: [-4 * TX, 17 * TX, 0], color: pal('husk.doubt.base'), rot: [0, 0, 0.15] },
  { size: [7 * TX, TX, 7 * TX], pos: [-4 * TX, 19.5 * TX, 0], color: pal('mat.crate.dark'), rot: [0, 0, 0.15] },
  { size: [TX, 6 * TX, 0.5 * TX], pos: [-5.5 * TX, 17 * TX, 3.75 * TX], color: pal('mat.crate.base'), rot: [0, 0, -0.15] },
  { size: [8 * TX, 4 * TX, 0.5 * TX], pos: [-TX, 10.5 * TX, 4.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-3.5 * TX, 10.5 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [1.5 * TX, 10.5 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 10 * TX, 3 * TX], pos: [-7 * TX, 9 * TX, 3 * TX], color: pal('cold.dim'), rot: [0, 0, 0.25], name: 'armL' },
  { size: [5 * TX, 2 * TX, 2 * TX], pos: [-5 * TX, 5 * TX, 4 * TX], color: pal('cold.rim'), rot: [0, 0, -0.36] },
  { size: [2 * TX, 10 * TX, 3 * TX], pos: [7 * TX, 9 * TX, 3 * TX], color: pal('cold.dim'), rot: [0, 0, -0.25], name: 'armR' },
  { size: [5 * TX, 2 * TX, 2 * TX], pos: [5 * TX, 5 * TX, 4 * TX], color: pal('cold.rim'), rot: [0, 0, 0.36] },
  { size: [6 * TX, 3 * TX, 4 * TX], pos: [-6 * TX, 21 * TX, 0], color: pal('mat.crate.base'), rot: [0, 0, 0.28] },
];

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = t % (view.allied ? 3.55 : 3.97), first = view.allied ? 2.3 : 2.65;
  const state = !action || beat < first ? 'walk' : beat < first + (view.allied ? 0.7 : 0.76) ? 'tell' : 'second';
  const pulse = state === 'walk' ? 0 : view.allied ? Math.min(1, (beat - first) / 0.7)
    : state === 'tell' ? (beat - first) / 0.76 : Math.min(1, 1 - (3.97 - beat) / 0.76);
  const swing = state === 'walk' ? 0.055 * Math.sin(t * 9) : 0;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  for (const arm of view.parts.get('armL') ?? []) arm.rotation.x = -swing;
  for (const arm of view.parts.get('armR') ?? []) arm.rotation.x = swing;
  return state;
}

export default { id: 'backlog', before, span: 2.85, center: 0.9, pose };

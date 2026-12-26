import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [6 * TX, 9 * TX, 6 * TX], pos: [0, 7 * TX, 0], color: pal('husk.doubt.base'), rot: [0, 0, -0.19], name: 'body' },
  { size: [7 * TX, 5 * TX, 6 * TX], pos: [2 * TX, 11 * TX, 0], color: pal('husk.doubt.hi'), rot: [0, 0, -0.18], name: 'head' },
  { size: [6 * TX, 4 * TX, 0.5 * TX], pos: [2 * TX, 11 * TX, 3.75 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [0.5 * TX, 11 * TX, 4.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [3.5 * TX, 11 * TX, 4.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 7 * TX, 2 * TX], pos: [-4 * TX, 6 * TX, TX], color: pal('cold.dim'), rot: [0, 0, 0.55], name: 'armL' },
  { size: [2 * TX, 5 * TX, 3 * TX], pos: [-2 * TX, 2 * TX, 0], color: pal('husk.doubt.dark'), rot: [0, 0, 0.55], name: 'legL' },
  { size: [2 * TX, 7 * TX, 2 * TX], pos: [4 * TX, 6 * TX, TX], color: pal('cold.dim'), rot: [0, 0, -0.55], name: 'armR' },
  { size: [2 * TX, 5 * TX, 3 * TX], pos: [2 * TX, 2 * TX, 0], color: pal('husk.doubt.dark'), rot: [0, 0, -0.55], name: 'legR' },
  { size: [2 * TX, 5 * TX, 2 * TX], pos: [-3 * TX, 11 * TX, 0], color: pal('cold.rim'), rot: [0, 0, 0.65] },
  { size: [2 * TX, 2 * TX, 2 * TX], pos: [-5 * TX, 13 * TX, 0], color: pal('cold.dim') },
  { size: [3 * TX, TX, 0.5 * TX], pos: [0, 4 * TX, 3.25 * TX], color: pal('cold.body') },
];

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = t % (view.allied ? 11 : 4.95);
  const state = view.allied ? beat < 8 ? 'burn' : 'spent' : !action || beat < 0.7 ? 'walk' : beat < 1.45 ? 'tell' : beat < 2.25 ? 'dash' : 'rest';
  const air = (beat - 1.45) / 0.8;
  const pulse = state === 'burn' ? beat / 8 : state === 'spent' ? 0.1 : state === 'tell' ? (beat - 0.7) / 0.75 : state === 'dash' ? 1 : 0;
  const pace = state === 'walk' ? 0.3 : state === 'burn' ? Math.min(0.5, 0.3 * (1 + 0.15 * beat)) : state === 'dash' ? 0.5 : 0;
  const swing = pace * Math.sin(t * 9);
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  view.group.position.y = state === 'dash' ? 4 * air * (1 - air) * 1.22 : 0;
  for (const [name, reach] of [['legL', 1], ['legR', -1], ['armL', -0.6], ['armR', 0.6]] as const)
    for (const limb of view.parts.get(name) ?? []) limb.rotation.x = swing * reach;
  return state;
}

export default { id: 'burnout', before, span: 1.9, center: 0.55, pose };

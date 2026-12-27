import { Color } from 'three';
import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { allyColor } from '../../../../src/enemies/tiers';
import type { buildModel } from '../../../../src/entities/enemies';

type View = ReturnType<typeof buildModel>;

const before: ModelPart[] = [
  { size: [9 * TX, 12 * TX, 6 * TX], pos: [0, 6 * TX, 0], color: pal('husk.doubt.dark') },
  { size: [9 * TX, 8 * TX, 7 * TX], pos: [TX, 14 * TX, 0], color: pal('husk.doubt.hi'), rot: [0, 0, 0.1], name: 'head' },
  { size: [7 * TX, 4 * TX, 0.5 * TX], pos: [0, 0, 4.25 * TX], color: pal('ink.void'), rot: [0, 0, -0.1], parent: 'head' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-1.5 * TX, 0.25 * TX, 4.75 * TX], color: pal('cold.white'), rot: [0, 0, -0.1], glow: true, name: 'tell', parent: 'head' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [2.5 * TX, -0.25 * TX, 4.75 * TX], color: pal('cold.white'), rot: [0, 0, -0.1], glow: true, name: 'tell', parent: 'head' },
  { size: [2 * TX, 10 * TX, 3 * TX], pos: [-5 * TX, 9 * TX, TX], color: pal('husk.doubt.base'), rot: [0, 0, 0.12], name: 'armL' },
  { size: [7 * TX, 2 * TX, 2 * TX], pos: [-3 * TX, 9 * TX, 3 * TX], color: pal('cold.dim'), rot: [0, 0, -0.84] },
  { size: [2 * TX, 6 * TX, 3 * TX], pos: [-3 * TX, 20 * TX, 0], color: pal('cold.rim') },
  { size: [4 * TX, 2 * TX, 3 * TX], pos: [-4 * TX, 23 * TX, 0], color: pal('cold.rim') },
  { size: [2 * TX, 10 * TX, 3 * TX], pos: [5 * TX, 9 * TX, TX], color: pal('husk.doubt.base'), rot: [0, 0, -0.12], name: 'armR' },
  { size: [7 * TX, 2 * TX, 2 * TX], pos: [3 * TX, 9 * TX, 5 * TX], color: pal('cold.dim'), rot: [0, 0, 0.84] },
  { size: [2 * TX, 6 * TX, 3 * TX], pos: [3 * TX, 22 * TX, 0], color: pal('cold.rim') },
  { size: [4 * TX, 2 * TX, 3 * TX], pos: [4 * TX, 25 * TX, 0], color: pal('cold.rim') },
];

const hot = new Color(pal('cold.white'));

function swell(view: View, pulse: number) {
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  view.tells.forEach((m, i) => {
    m.color.copy(view.tellBase[i]).lerp(hot, pulse);
    if (view.allied) m.color.setHex(allyColor(m.color.getHex()));
  });
}

const pose = (view: View, t: number, action: boolean) => {
  const beat = t % 3.2;
  const state = !action || beat < 0.52 ? 'walk' : beat < 1.04 ? 'feint' : beat < 1.66 ? 'tell' : beat < 2.18 ? 'run' : 'rest';
  const swing = action && state !== 'tell' && state !== 'rest' ? 0.3 * Math.sin(t * 9) : 0;
  for (const arm of view.parts.get('armL') ?? []) arm.rotation.x = -swing;
  for (const arm of view.parts.get('armR') ?? []) arm.rotation.x = swing;
  swell(view, state === 'feint' ? (beat < 0.79 ? 0.3 : 0.68) : state === 'tell' ? (beat - 1.04) / 0.62 : state === 'run' ? 0.35 : 0);
  return state;
};

export default { id: 'second-guessing', before, span: 2.7, center: 0.85, pose };

import { Color } from 'three';
import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { allyColor } from '../../../../src/enemies/tiers';
import type { buildModel } from '../../../../src/entities/enemies';

type View = ReturnType<typeof buildModel>;

const before: ModelPart[] = [
  { size: [7 * TX, 11 * TX, 6 * TX], pos: [0, 6 * TX, 0], color: pal('husk.doubt.dark'), name: 'body' },
  { size: [9 * TX, 7 * TX, 7 * TX], pos: [-0.5 * TX, 11 * TX, 0], color: pal('husk.doubt.hi'), rot: [0, 0, -0.1] },
  { size: [6 * TX, 4 * TX, 0.5 * TX], pos: [-2 * TX, 11 * TX, 4.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-3.5 * TX, 11 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-0.5 * TX, 11 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 3 * TX, 3 * TX], pos: [-2 * TX, TX, 0], color: pal('husk.doubt.base'), rot: [0, 0, -0.08], name: 'legL' },
  { size: [2 * TX, 3 * TX, 3 * TX], pos: [2 * TX, TX, 0], color: pal('husk.doubt.base'), rot: [0, 0, 0.08], name: 'legR' },
  { size: [7 * TX, 8 * TX, TX], pos: [3.5 * TX, 9 * TX, 5 * TX], color: pal('paper.base'), rot: [0, 0, -0.28] },
  { size: [5 * TX, TX, 0.5 * TX], pos: [3.25 * TX, 10 * TX, 5.75 * TX], color: pal('ink.line'), rot: [0, 0, -0.28] },
  { size: [3 * TX, TX, 0.5 * TX], pos: [2.5 * TX, 7 * TX, 5.75 * TX], color: pal('ink.line'), rot: [0, 0, -0.28] },
  { size: [TX, TX, 0.5 * TX], pos: [0.5 * TX, 8.5 * TX, 5.75 * TX], color: pal('ink.line'), rot: [0, 0, -0.28] },
  { size: [TX, TX, 0.5 * TX], pos: [4.5 * TX, 7.5 * TX, 5.75 * TX], color: pal('ink.line'), rot: [0, 0, -0.28] },
  { size: [2 * TX, 6 * TX, 3 * TX], pos: [5 * TX, 5 * TX, 4.5 * TX], color: pal('cold.dim'), rot: [0, 0, 0.13], name: 'armR' },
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
  const beat = t % 3.45;
  const state = !action || beat < 0.53 ? 'walk' : beat < 0.9 ? 'feint' : beat < 1.62 ? 'tell' : beat < 2.2 ? 'run' : 'rest';
  const swing = action && state !== 'tell' && state !== 'rest' ? 0.4 * Math.sin(t * 9) : 0;
  for (const [name, turn] of [['legL', 1], ['legR', -1], ['armR', 0.6]] as const)
    for (const limb of view.parts.get(name) ?? []) limb.rotation.x = turn * swing;
  swell(view, state === 'feint' ? (beat < 0.65 ? 0.3 : 0.68) : state === 'tell' ? (beat - 0.9) / 0.72 : state === 'run' ? 0.35 : 0);
  return state;
};

export default { id: 'pretence', before, span: 1.95, center: 0.6, pose };

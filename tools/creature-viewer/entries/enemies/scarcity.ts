import { Color } from 'three';
import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { allyColor } from '../../../../src/enemies/tiers';
import type { buildModel } from '../../../../src/entities/enemies';

type View = ReturnType<typeof buildModel>;

const before: ModelPart[] = [
  { size: [8 * TX, 5 * TX, 5 * TX], pos: [0, 4 * TX, 0], color: pal('husk.doubt.base'), name: 'body' },
  { size: [6 * TX, 4 * TX, 0.5 * TX], pos: [0, 4.25 * TX, 2.75 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-1.5 * TX, 4.25 * TX, 3.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [1.5 * TX, 4.25 * TX, 3.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [5 * TX, 3 * TX, 3 * TX], pos: [0, 1.5 * TX, 4 * TX], color: pal('mat.crate.dark') },
  { size: [5 * TX, TX, 4 * TX], pos: [0, 2.5 * TX, 4 * TX], color: pal('mat.crate.base') },
  { size: [2 * TX, 4 * TX, 2 * TX], pos: [-3 * TX, 2 * TX, 4 * TX], color: pal('cold.dim'), rot: [0, 0, 0.56], name: 'armL' },
  { size: [2 * TX, 2 * TX, 4 * TX], pos: [-4 * TX, TX, 0], color: pal('husk.doubt.hi') },
  { size: [2 * TX, 4 * TX, 2 * TX], pos: [3 * TX, 2 * TX, 4 * TX], color: pal('cold.dim'), rot: [0, 0, -0.56], name: 'armR' },
  { size: [2 * TX, 2 * TX, 4 * TX], pos: [4 * TX, TX, 0], color: pal('husk.doubt.hi') },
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
  const state = action && t % 3 < 1.6 ? 'flee' : 'guard';
  const swing = state === 'flee' ? 0.3 * Math.sin(t * 9) : 0;
  for (const arm of view.parts.get('armL') ?? []) arm.rotation.x = -swing;
  for (const arm of view.parts.get('armR') ?? []) arm.rotation.x = swing;
  swell(view, state === 'guard' ? 0.45 : 0.5 + 0.5 * Math.sin(3 * t));
  return state;
};

export default { id: 'scarcity', before, span: 1.7, center: 0.32, pose };

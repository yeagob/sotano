import { Color } from 'three';
import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { allyColor } from '../../../../src/enemies/tiers';
import type { buildModel } from '../../../../src/entities/enemies';

type View = ReturnType<typeof buildModel>;

const before: ModelPart[] = [
  { size: [7 * TX, 6 * TX, 5 * TX], pos: [TX, 5 * TX, 0], color: pal('husk.panic.base'), rot: [0, 0, -0.33], name: 'body' },
  { size: [6 * TX, 4 * TX, 0.5 * TX], pos: [1.5 * TX, 5 * TX, 3.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [0.5 * TX, 5 * TX, 3.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [3.5 * TX, 5 * TX, 3.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [5 * TX, 2 * TX, 3 * TX], pos: [-2 * TX, TX, 0], color: pal('husk.panic.hi'), rot: [0, 0, -0.15], name: 'legL' },
  { size: [3 * TX, 2 * TX, 3 * TX], pos: [4 * TX, TX, 0], color: pal('husk.panic.hi'), rot: [0, 0, -0.25], name: 'legR' },
  { size: [4 * TX, TX, 3 * TX], pos: [-3 * TX, 6 * TX, 0], color: pal('cold.dim'), rot: [0, 0, -0.33] },
  { size: [3 * TX, TX, 3 * TX], pos: [-2 * TX, 8 * TX, 0], color: pal('cold.rim'), rot: [0, 0, -0.33] },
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
  const swing = action ? 0.4 * Math.sin(t * 9) : 0;
  for (const leg of view.parts.get('legL') ?? []) leg.rotation.x = swing;
  for (const leg of view.parts.get('legR') ?? []) leg.rotation.x = -swing;
  swell(view, action ? 0.5 + 0.5 * Math.sin(3 * t) : 0);
  return action ? 'flee' : 'still';
};

export default { id: 'shortcut', before, span: 1.4, center: 0.35, pose };

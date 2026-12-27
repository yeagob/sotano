import { Color } from 'three';
import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { allyColor } from '../../../../src/enemies/tiers';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [11 * TX, 8 * TX, 8 * TX], pos: [0, 7 * TX, 0], color: pal('husk.panic.base'), name: 'body' },
  { size: [8 * TX, 3 * TX, 7 * TX], pos: [-0.5 * TX, 12 * TX, 0], color: pal('husk.panic.hi') },
  { size: [6 * TX, TX, 5 * TX], pos: [-0.5 * TX, 14 * TX, 0], color: pal('cold.rim') },
  { size: [2 * TX, 4 * TX, 3 * TX], pos: [-4 * TX, 2 * TX, 0], color: pal('husk.panic.hi'), rot: [0, 0, -0.18], name: 'legL' },
  { size: [2 * TX, 6 * TX, 4 * TX], pos: [-6 * TX, 10 * TX, 0], color: pal('husk.panic.hi'), rot: [0, 0, 0.4] },
  { size: [2 * TX, 4 * TX, 3 * TX], pos: [4 * TX, 2 * TX, 0], color: pal('husk.panic.hi'), rot: [0, 0, 0.18], name: 'legR' },
  { size: [2 * TX, 6 * TX, 4 * TX], pos: [6 * TX, 10 * TX, 0], color: pal('husk.panic.hi'), rot: [0, 0, -0.4] },
  { size: [2 * TX, 3 * TX, 0.5 * TX], pos: [0, 5 * TX, 4.25 * TX], color: pal('captive.ember'), glow: true, name: 'core' },
  { size: [2 * TX, TX, 0.5 * TX], pos: [2 * TX, 4 * TX, 4.25 * TX], color: pal('captive.ember'), glow: true, name: 'core' },
  { size: [TX, 2 * TX, 0.5 * TX], pos: [-TX, 6 * TX, 4.25 * TX], color: pal('captive.ember'), glow: true, name: 'core' },
  { size: [7 * TX, 4 * TX, 0.5 * TX], pos: [0, 9 * TX, 4.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-2 * TX, 9 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'eye' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [2 * TX, 9 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'eye' },
];

const hot = new Color(pal('cold.white'));

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = t % 2.4;
  const swelling = action && beat >= 0.1 && beat < 1;
  const pulse = swelling ? Math.min(1, Math.ceil((beat - 0.1) / 0.3)  / 3) : 0.15 + 0.15 * Math.sin(t * 11);
  const swing = action && !swelling ? 0.5 * Math.sin(t * 9) : 0;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  for (const leg of view.parts.get('legL') ?? []) leg.rotation.x = swing;
  for (const leg of view.parts.get('legR') ?? []) leg.rotation.x = -swing;
  view.tells.forEach((m, i) => {
    m.color.copy(view.tellBase[i]).lerp(hot, pulse);
    if (view.allied) m.color.setHex(allyColor(m.color.getHex()));
  });
  return { state: swelling ? 'swell' : 'rush', pulse, speed: action && !swelling ? 3.4 : 0 };
}

export default { id: 'panic', before, span: 2.1, center: 0.55, pose };

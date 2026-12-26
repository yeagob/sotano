import { Color } from 'three';
import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { allyColor } from '../../../../src/enemies/tiers';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [9 * TX, 9 * TX, 7 * TX], pos: [0, 8 * TX, 0], color: pal('husk.panic.base'), name: 'body' },
  { size: [13 * TX, 3 * TX, 8 * TX], pos: [0, 4 * TX, 0], color: pal('husk.panic.hi') },
  { size: [7 * TX, 2 * TX, 6 * TX], pos: [0, 13 * TX, 0], color: pal('cold.rim') },
  { size: [3 * TX, 2 * TX, 3 * TX], pos: [0, 15 * TX, 0], color: pal('cold.dim') },
  { size: [2 * TX, 3 * TX, 3 * TX], pos: [-4 * TX, 1.5 * TX, 0], color: pal('husk.doubt.base'), rot: [0, 0, -0.21], name: 'legL' },
  { size: [2 * TX, 4 * TX, 2 * TX], pos: [-6 * TX, 14 * TX, 0], color: pal('cold.rim'), rot: [0, 0, 0.63] },
  { size: [2 * TX, 3 * TX, 3 * TX], pos: [4 * TX, 1.5 * TX, 0], color: pal('husk.doubt.base'), rot: [0, 0, 0.21], name: 'legR' },
  { size: [2 * TX, 4 * TX, 2 * TX], pos: [6 * TX, 14 * TX, 0], color: pal('cold.rim'), rot: [0, 0, -0.63] },
  { size: [3 * TX, 2 * TX, 0.5 * TX], pos: [0, 4 * TX, 4.25 * TX], color: pal('captive.ember'), glow: true, name: 'core' },
  { size: [7 * TX, 4 * TX, 0.5 * TX], pos: [0, 9 * TX, 3.75 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-2 * TX, 9 * TX, 4.25 * TX], color: pal('cold.white'), glow: true, name: 'eye' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [2 * TX, 9 * TX, 4.25 * TX], color: pal('cold.white'), glow: true, name: 'eye' },
];

const hot = new Color(pal('cold.white'));

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = t % 2.6;
  const ringing = action && beat >= 1.3 && beat < 2.35;
  const pulse = ringing ? (beat < 1.8 ? 0.56 : 1) : 0;
  const swing = action && beat < 1.3 ? 0.5 * Math.sin(t * 9) : 0;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  for (const leg of view.parts.get('legL') ?? []) leg.rotation.x = swing;
  for (const leg of view.parts.get('legR') ?? []) leg.rotation.x = -swing;
  view.tells.forEach((m, i) => {
    m.color.copy(view.tellBase[i]).lerp(hot, pulse);
    if (view.allied) m.color.setHex(allyColor(m.color.getHex()));
  });
  return ringing ? (beat < 1.8 ? 'first bell' : 'second bell') : 'rush';
}

export default { id: 'alarm', before, span: 2.4, center: 0.52, pose };

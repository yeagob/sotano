import { Color } from 'three';
import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { allyColor } from '../../../../src/enemies/tiers';
import type { buildModel } from '../../../../src/entities/enemies';

type View = ReturnType<typeof buildModel>;

const before: ModelPart[] = [
  { size: [10 * TX, 4 * TX, 4 * TX], pos: [0, 8 * TX, 0], color: pal('husk.doubt.hi'), name: 'body' },
  { size: [7 * TX, 4 * TX, 0.5 * TX], pos: [0, 8 * TX, 2.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-2 * TX, 8 * TX, 2.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [2 * TX, 8 * TX, 2.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [3 * TX, 8 * TX, 4 * TX], pos: [-5 * TX, 5 * TX, 0], color: pal('husk.doubt.base') },
  { size: [10 * TX, 2 * TX, 4 * TX], pos: [0, TX, 0], color: pal('cold.dim') },
  { size: [3 * TX, 6 * TX, 4 * TX], pos: [5 * TX, 3 * TX, 0], color: pal('husk.doubt.hi') },
  { size: [5 * TX, 2 * TX, 3 * TX], pos: [3 * TX, 5 * TX, TX], color: pal('cold.rim') },
  { size: [2 * TX, 2 * TX, 3 * TX], pos: [TX, 4 * TX, TX], color: pal('cold.rim') },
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
  const state = action && t % 3.75 < 1.45 ? 'repeat' : 'orbit';
  view.group.position.y = 0.3 + 0.3 * Math.sin(1.68 * t);
  swell(view, state === 'repeat' ? 0.35 : 0.12);
  return state;
};

export default { id: 'rumination', before, span: 2.4, center: 0.75, pose };

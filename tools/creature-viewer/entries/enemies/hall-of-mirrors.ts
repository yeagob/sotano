import { Color } from 'three';
import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import { allyColor } from '../../../../src/enemies/tiers';
import type { buildModel } from '../../../../src/entities/enemies';

type View = ReturnType<typeof buildModel>;

const before: ModelPart[] = [
  { size: [31 * TX, 4 * TX, 8 * TX], pos: [0, 2 * TX, 0], color: pal('mat.obsidian.dark'), name: 'body' },
  { size: [9 * TX, 25 * TX, 7 * TX], pos: [-10 * TX, 13.5 * TX, 0], color: pal('mat.obsidian.hi') },
  { size: [7 * TX, 21 * TX, TX], pos: [-10 * TX, 13.5 * TX, 4 * TX], color: pal('mat.obsidian.dark') },
  { size: [9 * TX, TX, 7 * TX], pos: [-10 * TX, 26 * TX, 0], color: pal('cold.dim') },
  { size: [TX, 17 * TX, 0.5 * TX], pos: [-13 * TX, 14.5 * TX, 4.75 * TX], color: pal('cold.dim') },
  { size: [4 * TX, TX, 0.5 * TX], pos: [-9 * TX, 19 * TX, 4.75 * TX], color: pal('cold.rim'), rot: [0, 0, 0.6] },
  { size: [4 * TX, 2 * TX, 0.5 * TX], pos: [-10 * TX, 13 * TX, 5 * TX], color: pal('cold.dim') },
  { size: [2 * TX, 6 * TX, 0.5 * TX], pos: [-10 * TX, 9 * TX, 5 * TX], color: pal('cold.dim') },
  { size: [9 * TX, 32 * TX, 7 * TX], pos: [0, 17 * TX, 0], color: pal('mat.obsidian.hi') },
  { size: [7 * TX, 28 * TX, TX], pos: [0, 17 * TX, 4 * TX], color: pal('mat.obsidian.dark') },
  { size: [9 * TX, TX, 7 * TX], pos: [0, 33 * TX, 0], color: pal('cold.dim') },
  { size: [TX, 24 * TX, 0.5 * TX], pos: [-3 * TX, 18 * TX, 4.75 * TX], color: pal('cold.dim') },
  { size: [4 * TX, TX, 0.5 * TX], pos: [TX, 26 * TX, 4.75 * TX], color: pal('cold.rim'), rot: [0, 0, 0.6] },
  { size: [6 * TX, 4 * TX, 0.5 * TX], pos: [0, 16 * TX, 5.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-1.5 * TX, 16 * TX, 5.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [1.5 * TX, 16 * TX, 5.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [9 * TX, 25 * TX, 7 * TX], pos: [10 * TX, 13.5 * TX, 0], color: pal('mat.obsidian.hi') },
  { size: [7 * TX, 21 * TX, TX], pos: [10 * TX, 13.5 * TX, 4 * TX], color: pal('mat.obsidian.dark') },
  { size: [9 * TX, TX, 7 * TX], pos: [10 * TX, 26 * TX, 0], color: pal('cold.dim') },
  { size: [TX, 17 * TX, 0.5 * TX], pos: [7 * TX, 14.5 * TX, 4.75 * TX], color: pal('cold.dim') },
  { size: [4 * TX, TX, 0.5 * TX], pos: [11 * TX, 19 * TX, 4.75 * TX], color: pal('cold.rim'), rot: [0, 0, 0.6] },
  { size: [4 * TX, 2 * TX, 0.5 * TX], pos: [10 * TX, 13 * TX, 5 * TX], color: pal('cold.dim') },
  { size: [2 * TX, 6 * TX, 0.5 * TX], pos: [10 * TX, 9 * TX, 5 * TX], color: pal('cold.dim') },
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
  const beat = t % 2.6;
  swell(view, action ? beat / 5.2 : 0);
  return action && beat < 1.01 ? 'reflect' : 'still';
};

export default { id: 'hall-of-mirrors', before, span: 3.0, center: 1.02, pose };

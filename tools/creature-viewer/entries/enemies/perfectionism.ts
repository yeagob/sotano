import { pal } from '../../../../src/content/palette';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

const before: ModelPart[] = [
  { size: [12 * TX, 22 * TX, 7 * TX], pos: [0, 12 * TX, 0], color: pal('husk.doubt.dark'), name: 'body' },
  { size: [12 * TX, 2 * TX, 7 * TX], pos: [0, 24 * TX, 0], color: pal('husk.doubt.hi') },
  { size: [10 * TX, 7 * TX, 6 * TX], pos: [0, 26 * TX, 0], color: pal('paper.base') },
  { size: [7 * TX, 4 * TX, 0.5 * TX], pos: [0, 26 * TX, 3.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-2 * TX, 26 * TX, 3.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [2 * TX, 26 * TX, 3.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 10 * TX, 8 * TX], pos: [-6 * TX, 24 * TX, 0], color: pal('paper.dark') },
  { size: [6 * TX, 2 * TX, 7 * TX], pos: [-5 * TX, 30 * TX, 0], color: pal('paper.hi') },
  { size: [4 * TX, 2 * TX, 6 * TX], pos: [-3 * TX, TX, 0], color: pal('husk.doubt.hi'), name: 'legL' },
  { size: [2 * TX, 10 * TX, 8 * TX], pos: [6 * TX, 24 * TX, 0], color: pal('paper.dark') },
  { size: [6 * TX, 2 * TX, 7 * TX], pos: [5 * TX, 30 * TX, 0], color: pal('paper.hi') },
  { size: [4 * TX, 2 * TX, 6 * TX], pos: [3 * TX, TX, 0], color: pal('husk.doubt.hi'), name: 'legR' },
  { size: [5.5 * TX, 6 * TX, 2 * TX], pos: [-3 * TX, 5 * TX, 4.5 * TX], color: pal('paper.hi'), name: 'plate' },
  { size: [5.5 * TX, 6 * TX, 2 * TX], pos: [3 * TX, 5 * TX, 4.5 * TX], color: pal('paper.hi'), name: 'plate' },
  { size: [5.5 * TX, 6 * TX, 2 * TX], pos: [-3 * TX, 12 * TX, 4.5 * TX], color: pal('paper.hi'), name: 'plate' },
  { size: [5.5 * TX, 6 * TX, 2 * TX], pos: [3 * TX, 12 * TX, 4.5 * TX], color: pal('paper.hi'), name: 'plate' },
  { size: [5.5 * TX, 6 * TX, 2 * TX], pos: [-3 * TX, 19 * TX, 4.5 * TX], color: pal('paper.hi'), name: 'plate' },
  { size: [5.5 * TX, 6 * TX, 2 * TX], pos: [3 * TX, 19 * TX, 4.5 * TX], color: pal('paper.hi'), name: 'plate' },
];

function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const beat = t % 3;
  const state = view.allied || !action || beat < 0.05 ? 'walk' : beat < 0.81 ? 'tell' : beat < 1.56 ? 'dash' : 'rest';
  const pulse = state === 'tell' ? (beat - 0.05) / 0.76 : state === 'dash' ? 1 : 0;
  const swing = state === 'walk' ? 0.2 * Math.sin(t * 9) : state === 'dash' ? 0.5 * Math.sin(t * 9) : 0;
  view.group.scale.set(1 + 0.35 * pulse, 1 + 0.2 * pulse, 1 + 0.35 * pulse);
  for (const leg of view.parts.get('legL') ?? []) leg.rotation.x = swing;
  for (const leg of view.parts.get('legR') ?? []) leg.rotation.x = -swing;
  return { state, pulse };
}

export default { id: 'perfectionism', before, span: 2.85, center: 0.95, pose };

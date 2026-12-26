import { Color } from 'three';
import { pal } from '../../../../src/content/palette';
import { allyColor } from '../../../../src/enemies/tiers';
import { TX, type ModelPart } from '../../../../src/enemies/types';
import type { buildModel } from '../../../../src/entities/enemies';

// Original model at 3d49443. Only the private comparison imports this copy.
const before: ModelPart[] = [
  { size: [28 * TX, 20 * TX, 14 * TX], pos: [0, 16 * TX, 0], color: pal('husk.panic.base'), name: 'body' },
  { size: [28 * TX, 2 * TX, 14 * TX], pos: [0, 27 * TX, 0], color: pal('husk.panic.hi') },
  { size: [4 * TX, 4 * TX, TX / 2], pos: [-6 * TX, 17 * TX, 7.25 * TX], color: pal('ink.void') },
  { size: [4 * TX, 4 * TX, TX / 2], pos: [6 * TX, 17 * TX, 7.25 * TX], color: pal('ink.void') },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [-6 * TX, 17.5 * TX, 7.5 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [2 * TX, 2 * TX, TX / 2], pos: [6 * TX, 17.5 * TX, 7.5 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  { size: [8 * TX, 8 * TX, 8 * TX], pos: [-8 * TX, 4 * TX, 0], color: pal('husk.panic.dark'), name: 'legL' },
  { size: [8 * TX, 8 * TX, 8 * TX], pos: [8 * TX, 4 * TX, 0], color: pal('husk.panic.dark'), name: 'legR' },
];

const hot = new Color(pal('cold.white'));

export type View = ReturnType<typeof buildModel>;

export function beats(view: View, t: number, action: boolean, windup: number, act: number, held: number, move = 0.9) {
  const beat = t % (move + windup + act + 0.9);
  const state = !action ? 'idle' : beat < move ? 'move' : beat < move + windup ? 'windup'
    : beat < move + windup + act ? 'act' : 'recover';
  const pulse = state === 'move' ? 0.1 : state === 'windup' ? (beat - move) / windup : state === 'act' ? held : 0;
  const width = 1 + pulse * 0.35;
  view.group.scale.set(width, 1 + pulse * 0.2, width);
  view.tells.forEach((m, i) => {
    m.color.copy(view.tellBase[i]).lerp(hot, pulse);
    if (view.allied) m.color.setHex(allyColor(m.color.getHex()));
  });
  return state;
}

export const live = (view: View, state: string) => ({ state, pulse: Math.max(0, (view.group.scale.x - 1) / 0.35) });

export function emitted(view: View, t: number, action: boolean, stage: number, every: number) {
  const pulse = action ? (t + every - 0.15) % every / every * 0.5 : 0;
  const width = 1 + pulse * 0.35;
  view.group.scale.set(width, 1 + pulse * 0.2, width);
  view.tells.forEach((m, i) => {
    m.color.copy(view.tellBase[i]).lerp(hot, pulse);
    if (view.allied) m.color.setHex(allyColor(m.color.getHex()));
  });
  return { state: 'move', stage, pulse };
}

function pose(view: View, t: number, action: boolean) {
  const state = beats(view, t, action, 0.65, 0.55, 0.6, 0.1);
  const swing = state === 'move' || state === 'act' ? Math.sin(t * 9) * 0.5 : 0;
  for (const leg of view.parts.get('legL') ?? []) leg.rotation.x = swing;
  for (const leg of view.parts.get('legR') ?? []) leg.rotation.x = -swing;
  return live(view, state);
}

export default { id: 'resistance', before, span: 3.55, center: 0.89, pose };

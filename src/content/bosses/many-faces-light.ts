import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { pal } from '../palette';
import { blow, strikeBeat } from './strike-beat';
import { box } from './resistance-light';

const base = pal('mat.obsidian.hi');
const cube = pal('mat.obsidian.accent');
const arm = pal('mat.obsidian.base');
const mask = pal('paper.base');
const socket = pal('ink.void');
const light = pal('cold.white');

function face(x: number, y: number, z: number, turn: number, wide: number, tall: number, slant: number): ModelPart[] {
  const eye = (side: -1 | 1) => box(
    [x + side * 1.75 * Math.cos(turn) + 0.75 * Math.sin(turn), y + 0.5, z - side * 1.75 * Math.sin(turn) + 0.75 * Math.cos(turn)],
    [wide, tall, 1], socket, { rot: [0, turn, side * slant], joint: 'dance' });
  return [box([x, y, z], [7, 8, 1.5], mask, { rot: [0, turn, 0], joint: 'dance' }), eye(-1), eye(1)];
}

export const manyFacesLight: ModelPart[] = [
  box([0, 1.5, 0], [15, 3, 15], base),
  box([0, 8, 0], [8, 11, 8], arm),
  box([0, 20, 0], [15, 15, 15], cube, { name: 'body' }),
  box([0, 28, 0], [17, 3, 17], base),
  box([-0.5, 31, -1], [10, 4, 9], base),

  box([0, 22, 7.5], [12, 6, 1.5], socket, { inlay: true }),
  box([-3, 22, 8.25], [4, 4, 1], light, { glow: true, name: 'tell' }),
  box([3, 22, 8.25], [4, 4, 1], light, { glow: true, name: 'tell' }),

  box([0, 9, 0], [25, 1.5, 1.5], arm, { joint: 'dance' }),
  box([0, 7, 0], [1.5, 1.5, 25], arm, { joint: 'dance' }),
  box([0, 5, 0], [26, 1.5, 1.5], arm, { rot: [0, -Math.PI / 4, 0], joint: 'dance' }),

  ...face(-12.5, 11, 0, -Math.PI / 2, 2.5, 1.5, 0.5),
  ...face(12.5, 9.5, 0, Math.PI / 2, 2, 3, 0),
  ...face(0, 9, 12.5, 0, 2.5, 1.5, -0.5),
  ...face(0, 10.5, -12.5, Math.PI, 2, 2, 0),
  ...face(9.25, 7.5, 9.25, Math.PI / 4, 2.5, 1, 0),
  ...face(-9.25, 7.5, -9.25, -3 * Math.PI / 4, 1.5, 3, 0.3),
];

export const manyFacesJoints = { dance: [0, 7 * TX, 0] } as const;

const LEAD = [0, 0.7, 0.6];

export const manyFacesMotion: Motion = r => {
  const beat = strikeBeat(r);
  const lead = LEAD[r.stage] ?? 0;
  const u = lead ? Math.min(1, beat.since / lead) : 1, whirl = u * u * (3 - 2 * u);
  const coil = Math.min(1, 2 * beat.wind) ** 2;
  const fling = beat.since >= lead ? blow(beat.since - lead, 0.1, 0.45) : 0;
  r.turn('dance', 0, u < 1 ? -1.1 + (Math.PI * 2 + 1.1) * whirl : 0.05 * r.wave(0.25) - 1.1 * coil, 0);
  r.grow('dance', 1 - 0.18 * coil + 0.24 * fling, 1, 1 - 0.18 * coil + 0.24 * fling);
  r.shift('dance', 0, 2 * Math.sin(Math.PI * u) + 0.6 * coil + (lead ? 0 : 3 * fling), 0);
  if (u < 1 && r.every(0.09)) {
    r.mote('dance', [14, 1, 0], { color: cube, size: 1.8, life: 0.55, v: [0, 0.3, 0], spread: 2, drift: 0.2 });
  }
};

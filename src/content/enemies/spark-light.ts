import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { pal } from '../palette';
import { blow, tellBeat } from '../bosses/strike-beat';

type Triple = ModelPart['size'];
function box(pos: Triple, size: Triple, color: number, extra: Partial<ModelPart> = {}): ModelPart {
  return {
    pos: [pos[0] * TX, pos[1] * TX, pos[2] * TX],
    size: [size[0] * TX, size[1] * TX, size[2] * TX],
    color, ...extra,
  };
}

const fur = pal('mat.deepstone.hi');
const shade = pal('mat.deepstone.base');
const wire = pal('copper.hi');
const jolt = pal('el.water.foam');

function eye(x: number, y: number, height = 3): ModelPart {
  return { ...box([x, y, 8.25], [2, height, 0.5], pal('cold.white')), name: 'tell', glow: true };
}

function side(sign: -1 | 1): ModelPart[] {
  return [
    box([sign * 2, 2, 3], [1.5, 4, 1.5], wire),
    box([sign * 2, 2, -4], [1.5, 4, 1.5], wire),
    box([sign * 2.5, 12.5, 4.5], [2.5, 3.5, 2], shade, { rot: [-0.2, 0, sign * -0.2] }),
    box([sign * 3, 14.5, 4], [1.5, 2, 1], jolt, { rot: [-0.2, 0, sign * -0.2] }),
  ];
}

export const sparkLight: ModelPart[] = [
  box([0, 9, -1], [5.5, 5, 6], fur, { name: 'body' }),
  box([0, 6, -4], [5, 5, 3.5], shade),
  box([0, 5.5, 2.5], [5, 4, 3.5], shade),
  box([0, 9, 5], [8, 5.5, 5], fur),
  ...side(-1), ...side(1),
  box([0, 9, 7.5], [7, 4, 1.5], pal('ink.void'), { inlay: true }),
  eye(-1.75, 9), eye(1.75, 9),
  box([-1.5, 12, 0.5], [1, 4, 1], jolt, { rot: [0.3, 0, 0.35], joint: 'static' }),
  box([1.5, 12.5, -1], [1, 5, 1], jolt, { rot: [-0.1, 0, -0.35], joint: 'static' }),
  box([-1.5, 12, -3], [1, 4, 1], jolt, { rot: [-0.5, 0, 0.35], joint: 'static' }),
  box([2, 8.5, -6], [1.5, 7, 1.5], wire, { rot: [0, 0, -0.45], joint: 'static' }),
  box([2, 11.5, -6], [3.5, 1.5, 2], wire, { rot: [0, 0, 0.3], joint: 'static' }),
  box([2, 14.5, -6], [1.5, 7, 1.5], jolt, { rot: [0, 0, -0.45], joint: 'static' }),
];

export const sparkJoints = { static: [0, 9 * TX, -3 * TX] } as const;

export const sparkMotion: Motion = r => {
  const beat = tellBeat(r);
  const snap = blow(beat.since, 0.12, 0.35);
  const stand = Math.min(1, beat.wind * 1.6) * (1 - snap);
  r.grow('static', 1 - 0.45 * stand + 0.7 * snap, 1 + 0.55 * stand - 0.4 * snap, 1 + 0.12 * snap);
  r.turn('static', 0, 0, 0.06 * stand * r.wave(17) + 0.05 * (1 - stand) * r.wave(0.6));
  if ((snap === 1 && r.every(0.04)) || (beat.since > 1 && stand < 0.2 && r.every(1.7))) {
    r.mote('static', [2, 8, -3], { color: jolt, size: 0.8, len: 2.5, life: 0.22, v: [0, 1.6, 0], spread: 2, drift: 1.6 });
  }
};

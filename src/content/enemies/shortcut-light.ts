import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { pal } from '../palette';
import { memory, toward } from '../../render/ease';
import { shortcutRings } from './shortcut-tell';

type Triple = ModelPart['size'];
function box(pos: Triple, size: Triple, color: number, extra: Partial<ModelPart> = {}): ModelPart {
  return {
    pos: [pos[0] * TX, pos[1] * TX, pos[2] * TX],
    size: [size[0] * TX, size[1] * TX, size[2] * TX],
    color, ...extra,
  };
}

const jamb = pal('mat.palestone.hi');
const wall = pal('mat.palestone.base');
const door = pal('mat.meteorglass.hi');
const brass = pal('brass.hi');
const brick = pal('copper.base');
const ajar: Triple = [0, -0.35, 0];

function eye(x: number): ModelPart {
  return { ...box([x, 6.5, 2.75], [2, 2, 0.5], pal('cold.white')), name: 'tell', glow: true };
}

export const shortcutLight: ModelPart[] = [
  box([0, 6, -0.5], [8, 8, 3], wall, { name: 'body' }),
  box([0, 6, 1.5], [6, 7, 2], pal('ink.void'), { inlay: true }),
  eye(-1.25), eye(1.25),
  box([-3.5, 6, 0.5], [1.5, 8.5, 3.5], jamb),
  box([3.5, 6, 0.5], [1.5, 8.5, 3.5], jamb),
  box([0, 10.5, 0.5], [9.5, 1.5, 5.5], jamb, { rot: [0, 0, 0.1] }),
  box([-2.5, 1.5, 0.5], [2.5, 2.5, 1.5], pal('mat.heartwood.hi'), { name: 'legL' }),
  box([2.5, 1.5, 0.5], [2.5, 2.5, 1.5], pal('mat.heartwood.hi'), { name: 'legR' }),
  box([0, 2.5, 3], [5.5, 0.5, 3], pal('mat.heartwood.base'), { rot: [0.3, 0, 0] }),

  box([6.5, 6, 3.5], [5.5, 7.5, 1], door, { rot: ajar, joint: 'leaf' }),
  box([6.5, 7.5, 4], [3, 2.5, 1], pal('mat.meteorglass.base'), { rot: ajar, joint: 'leaf' }),
  box([8, 5, 5], [1, 1, 1], brass, { rot: ajar, joint: 'leaf' }),

  box([-1.5, 8, -2], [4, 1.5, 1], brick),
  box([1.5, 6, -2], [4, 1.5, 1], brick),
  box([-1, 4, -2], [4, 1.5, 1], brick),
];

export const shortcutJoints = { leaf: [3 * TX, 6 * TX, 2.75 * TX] } as const;

const LEAD = 0.75;
const hinge = memory({ swing: 0, rung: 9, rings: -1 });

export const shortcutMotion: Motion = r => {
  const h = hinge(r), rings = shortcutRings(r.seed);
  h.rung = h.rings >= 0 && rings !== h.rings ? 0 : h.rung + r.dt;
  h.rings = rings;
  const waits = h.rung < LEAD, bursts = h.rung < LEAD + 0.35;
  const shut = h.rung < 0.18, rattle = 0.12 * r.wave(12);
  const open = shut ? -2.75 : waits ? -1.9 + rattle : bursts ? 0.5
    : r.state === 'climb' || r.state === 'ceiling' ? -1.5
      : r.state === 'hang' ? -1.5 + 1.9 * r.pulse
        : r.state === 'fall' ? 0.5 : Math.min(1, r.speed / 1.8) * (-0.55 + 0.5 * r.wave(1.43));
  h.swing = toward(h.swing, open, waits || bursts ? 32 : 14, r.dt);
  const closed = Math.max(0, -h.swing / 2.79);
  r.turn('leaf', 0, h.swing, 0);
  r.shift('leaf', 0, 0, -0.6 * closed - 0.9 * Math.sin(Math.PI * Math.min(1, closed)));
  if (bursts && !waits && h.rung < LEAD + 0.12 && r.every(0.03)) {
    r.mote(null, [0, 1.5, 5], { color: wall, size: 0.9, life: 0.5, v: [0, 0.35, 0.8], spread: 2.5, drift: 0.5 });
  }
};

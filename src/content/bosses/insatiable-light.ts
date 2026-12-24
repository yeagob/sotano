import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { pal } from '../palette';
import { box } from './resistance-light';
import { blow, strikeBeat } from './strike-beat';

const wine = pal('mat.darkbrick.base');
const deep = pal('mat.darkbrick.dark');
const band = pal('mat.darkbrick.hi');
const brass = pal('brass.base');
const shine = pal('brass.hi');
const hollow = pal('ink.void');
const tooth = pal('bone.dim');

function fang(x: number, y: number, w: number, h: number): ModelPart {
  return box([x, y, 14], [w, h, 1.5], tooth, y > 6 ? { joint: 'jaw' } : {});
}

export const insatiableLight: ModelPart[] = [
  box([0, 11, 0], [26, 17, 25], wine, { name: 'body' }),
  box([0, 1.5, 0], [22, 3, 22], deep),
  box([0, 15.5, 0], [28, 5, 27], band),

  box([0, 22, 13], [32, 5, 4], brass),
  box([0, 22, -13], [32, 5, 4], brass),
  box([-13.5, 22.5, 0], [4, 5, 23], shine),
  box([13.5, 21.5, 0], [4, 5, 23], brass),
  box([0, 20, 0], [24, 1.5, 22.5], hollow),

  box([0, 7.5, 12.5], [18, 11, 1.5], hollow, { inlay: true }),
  box([0, 12.5, 13.5], [22, 3, 4], brass, { joint: 'jaw' }),
  box([0, 11.5, 13.25], [17.5, 2.5, 1], hollow, { joint: 'jaw' }),
  box([-10, 7, 13.5], [3, 8, 3], deep),
  box([10, 7, 13.5], [3, 8, 3], deep),
  box([0, 1.75, 14], [24, 3, 5], deep),
  fang(-6.5, 9.5, 3, 5),
  fang(-1.5, 10, 2.5, 3.5),
  fang(6.5, 10, 3, 4),
  fang(-7, 4, 2, 3),
  fang(0.5, 4.5, 3, 4),
  fang(7, 4, 2, 2.5),
  box([-4, 6, 13.25], [2, 2, 1], pal('cold.white'), { glow: true, name: 'core' }),
  box([4, 6, 13.25], [2, 2, 1], pal('cold.white'), { glow: true, name: 'core' }),

  box([-17, 17, 0], [7, 3, 5], shine),
  box([-19.5, 11.5, 0], [3, 13, 4], brass),
  box([-16.5, 6, 0], [8, 3, 5], shine),

  box([5.5, 23.5, 1], [10, 10, 10], pal('mat.crate.base'), { rot: [0.25, 0.4, -0.3], joint: 'meal' }),
  box([-6, 21.5, -4], [7, 7, 7], pal('mat.stone.base'), { rot: [-0.2, 0.3, 0.2], joint: 'meal' }),
];

export const insatiableJoints = {
  jaw: [0, 13 * TX, 12 * TX],
  meal: [0, 20 * TX, 0],
} as const;

export const insatiableMotion: Motion = r => {
  const beat = strikeBeat(r);
  const spat = r.stage === 0 && r.move === 0;
  const breath = spat || (r.stage === 0 && r.move === 1) || (r.stage === 1 && r.move === 3);
  const pull = r.state === 'act' && breath && !(spat && r.act >= 2);
  const shut = spat && r.state === 'act' && r.act >= 2 ? blow(r.act - 2, 0.2)
    : breath && !spat && r.state === 'recover' ? blow(beat.held, 0.2) : 0;
  const spit = pull || (breath && beat.count < 2) ? 0 : blow(beat.since);
  const open = pull ? 1 + 0.12 * r.wave(9) : Math.max(beat.wind, spit);
  r.shift('jaw', 0, 3 * open * (1 - shut) - 1.5 * shut, 0);
  r.shift('meal', 0, pull ? -4 + 0.4 * r.wave(8) : 5 * spit - 1.5 * beat.wind * (1 - shut) - 1.5 * shut, 0);
  r.turn('meal', 0, pull ? 0.1 * r.wave(1.6) : 0, 0.12 * spit);
  if (pull && r.every(0.11)) {
    r.mote(null, [0, 7, 32], { color: tooth, size: 1.5, life: 0.6, v: [0, 0, -1.9], spread: 6 });
  }
  if (shut === 1 && r.every(0.05)) {
    r.mote('jaw', [0, -4, 4], { color: tooth, size: 1.5, life: 0.5, v: [0, 0.6, 1.1], spread: 5, drift: 0.5, falls: true });
  }
};

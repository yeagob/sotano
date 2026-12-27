import { TX, type ModelPart } from '../../enemies/types';
import { memory, toward } from '../../render/ease';
import type { Motion } from '../../render/rig';
import { pal } from '../palette';
import { beat, ramp } from './beat';
import { box } from './resistance-light';

const dark = pal('brass.dark');
const brass = pal('brass.base');
const shine = pal('brass.hi');
const wood = pal('mat.crate.dark');
const smile = pal('paper.base');
const ink = pal('ink.void');
const light = pal('cold.white');

export const impostorLight: ModelPart[] = [
  box([0, 18, -0.5], [17, 28, 3], dark, { name: 'body' }),
  box([-9.5, 18, 0], [4, 29, 5], brass),
  box([9.5, 18, 0], [4, 29, 5], brass),
  box([0, 33.5, 0], [25, 4, 7], shine),
  box([0, 4.5, 0], [22, 4, 6], brass),
  box([-9, 1.5, 0], [7, 3, 11], dark),
  box([9, 1.5, 0], [7, 3, 11], dark),
  box([0, 37, 0], [11, 5, 5], brass),
  box([-10.5, 37, 0], [3, 4, 3], shine),
  box([11, 36.25, 0], [3, 4, 3], shine, { rot: [0, 0, -0.6] }),

  box([0, 19, 1.5], [15.5, 25, 1.5], ink, { inlay: true }),
  box([-3.5, 23, 2.5], [2, 2, 1], light, { glow: true, name: 'tell' }),
  box([3.5, 23, 2.5], [2, 2, 1], light, { glow: true, name: 'tell' }),
  box([0, 13, 3], [22.5, 4, 2], smile, { joint: 'smile' }),
  box([-12, 16, 3], [4, 5, 2.5], smile, { joint: 'smile' }),
  box([12, 16, 3], [4, 5, 2.5], smile, { joint: 'smile' }),
  box([-6, 13, 3.75], [1, 3, 1], ink, { joint: 'smile' }),
  box([0, 13, 3.75], [1, 3, 1], ink, { joint: 'smile' }),
  box([6, 13, 3.75], [1, 3, 1], ink, { joint: 'smile' }),

  box([1.5, 5, 3.5], [11, 3, 1], pal('paper.hi'), { rot: [0, 0, -0.14] }),
  box([1.5, 5, 4], [8, 1, 1], ink, { rot: [0, 0, 0.1] }),

  box([0, 12, -1.25], [4, 6, 3.5], pal('husk.doubt.hi')),
  box([-6.5, 12.25, -5.25], [1.5, 25, 1.5], wood, { rot: [0.3, 0, 0] }),
  box([6.5, 12.25, -5.25], [1.5, 25, 1.5], wood, { rot: [0.3, 0, 0] }),
];

export const impostorJoints = { smile: [0, 14 * TX, 3 * TX] } as const;

const mask = memory({ flip: 0, grin: 0 });

export const impostorMotion: Motion = r => {
  const b = beat(r), own = mask(r), t = b.since;
  const calls = r.state === 'move' && r.stage > 0 && b.stage === 1, rings = r.state === 'move' && b.stage === 2;
  const lead = rings ? 0.5 : 0;
  const caught = r.state === 'stun' || (calls || rings) && t >= lead && t < lead + 0.85;
  const forced = r.state === 'aim' ? r.pulse : r.state === 'run' ? 1
    : rings && t < lead ? ramp(t, 0, 0.3) : r.stage && !caught ? Math.min(1, r.pulse * 2) ** 4 : 0;
  const before = own.flip;
  if (r.dt) {
    own.flip = caught ? Math.min(1, own.flip + r.dt / 0.14) : Math.max(0, own.flip - r.dt / 0.4);
    own.grin = toward(own.grin, forced, forced < own.grin ? 25 : 12, r.dt);
  }
  const turned = caught ? own.flip : ramp(own.flip, 0, 1);
  const sag = caught && own.flip === 1 ? 0.14 + 0.07 * Math.sin(r.t * 9) : 0;
  r.turn('smile', 0, 0, Math.PI * turned - sag + 0.05 * own.grin * r.wave(12));
  r.shift('smile', 0, 1.2 * own.grin - 1.5 * turned + 5.5 * Math.sin(Math.PI * turned), 3.2 * Math.sin(Math.PI * turned));
  r.grow('smile', 1 + 0.38 * own.grin, 1 + 0.5 * own.grin, 1);

  const drops = caught && before < 1 && own.flip === 1;
  if (drops || own.grin > 0.6 && r.every(0.3)) for (let i = 0; i < (drops ? 4 : 1); i++) {
    r.mote(null, [drops ? i * 6 - 9 : r.wave(0.7) * 11, 14, 5], {
      color: smile, size: 0.9, len: 2.2, life: 1.2, v: [0.15, -0.5, 0.3], spread: 1.5, drift: 0.2,
    });
  }
};

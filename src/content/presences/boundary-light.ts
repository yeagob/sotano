import { TX, type ModelPart } from '../../enemies/types';
import type { Motion } from '../../render/rig';
import { memory, toward } from '../../render/ease';
import { pal, type PalToken } from '../palette';

type Triple = ModelPart['pos'];
const blocks = ([x, y, z]: Triple): Triple => [x * TX, y * TX, z * TX];
function box(pos: Triple, size: Triple, token: PalToken, extra: Partial<ModelPart> = {}): ModelPart {
  return { pos: blocks(pos), size: blocks(size), color: pal(token), ...extra };
}

const leaf = (s: -1 | 1): ModelPart[] => {
  const joint = s < 0 ? 'left' : 'right';
  return [
    box([s * 2.75, 16, 0], [5, 23.5, 0.75], 'cold.deep', { joint }),
    box([s * 0.7, 16, 0], [1.35, 24.25, 2], 'cloth.base', { joint }),
    box([s * 4.75, 16, 0], [1.25, 24.25, 2], 'cloth.base', { joint }),
    box([s * 2.75, 5, 0], [3.5, 2, 1.75], 'cloth.base', { joint }),
    box([s * 2.75, 14.5, 0], [3.5, 2, 1.75], 'cloth.base', { joint }),
    box([s * 2.75, 27, 0], [3.5, 2, 1.75], 'cloth.base', { joint }),
    box([s * 1.25, 14.5, 1], [1.25, 4, 0.75], 'brass.dark', { joint }),
    box([s * 1.25, 14.5, 1.75], [0.75, 2.5, 1], 'brass.hi', { joint }),
  ];
};

const jamb = (s: -1 | 1): ModelPart[] => [
  box([s * 6.5, 15.75, -1.375], [2, 23.5, 8.25], 'limestone.hi', { joint: 'frame' }),
  box([s * 6.625, 5, -1.25], [2.75, 3.5, 9.5], 'limestone.base', { joint: 'frame' }),
  box([s * 6.625, 27.5, -1.25], [2.75, 1.75, 9], 'limestone.base', { joint: 'frame' }),
  box([s * 4, 32.5, 3], [1.25, 1.25, 1.5], 'limestone.base', { joint: 'frame' }),
  box([s * 6.75, 32.5, 3], [1.25, 1.25, 1.5], 'limestone.base', { joint: 'frame' }),
];

export const boundaryLight: ModelPart[] = [
  box([0, 1, 0], [17.25, 2, 15], 'limestone.dark', { name: 'body' }),
  box([0, 2.5, 0], [16.25, 2, 12.5], 'limestone.base'),
  ...jamb(-1), ...jamb(1), ...leaf(-1), ...leaf(1),
  box([0, 30.5, -1.125], [15.75, 5, 8.25], 'limestone.hi', { joint: 'frame' }),
  box([0, 33.75, -1], [18, 1.75, 10.5], 'limestone.base', { joint: 'frame' }),
  box([0, 35.25, -1.25], [16, 1.5, 8.5], 'limestone.hi', { joint: 'frame' }),
  box([0, 30.5, 2.5], [5.5, 5.5, 2.5], 'limestone.base', { joint: 'frame' }),
  box([0, 32.5, 3], [6.5, 1.25, 3.25], 'limestone.hi', { joint: 'frame' }),
  box([0, 30.5, 3.5], [4, 3.5, 1], 'ink.void', { joint: 'frame' }),
  box([0, 30.5, 4], [2.25, 2.25, 0.5], 'cold.white', { name: 'tell', glow: true, joint: 'frame' }),
  box([0, 30.5, 4.625], [4.5, 4, 0.5], 'limestone.hi', { joint: 'lid' }),
  box([0, 21.5, 1.75], [13, 1.75, 0.75], 'iron.hi', { joint: 'bolt' }),
  box([0, 9, 1.75], [13, 1.75, 0.75], 'iron.hi', { joint: 'bolt' }),
  box([0, 15.75, -4.25], [2, 24, 0.5], 'light.hot', { glow: true, joint: 'warm' }),
  box([0, 3.6, 0.875], [2.5, 0.3, 9.75], 'light.hot', { glow: true, joint: 'spill' }),
  box([0, 16, -4.5], [2.5, 24.25, 0.5], 'cold.white', { glow: true, joint: 'cold' }),
];

const hinges = {
  frame: [0, 3.5, 0], left: [-4.75, 16, 1], right: [4.75, 16, 1], lid: [0, 32.5, 4.625], bolt: [-6.5, 15.25, 1.75],
  warm: [0, 3.75, -4.25], spill: [0, 3.6, -4], cold: [0, 16, -4.5],
} as const satisfies Record<string, Triple>;
type Joint = keyof typeof hinges;

export const boundaryJoints = Object.fromEntries(Object.entries(hinges).map(([name, at]) => [name, blocks([...at])])) as Record<Joint, Triple>;

const feel = memory({ joy: 0, shut: 0, wake: 0 });
const ease = (n: number) => { const x = Math.min(1, Math.max(0, n)); return x * x * (3 - 2 * x); };
const WAY = [0, 3.5, -2] as const;

export const boundaryMotion: Motion = r => {
  const own = feel(r), awake = r.kin === 'hostile', leaving = r.signs?.leaving ?? 0;
  const closed = !awake && !leaving && (r.hurt > 0 || !!r.signs?.silent);
  own.joy = toward(own.joy, r.touched > 0 ? 1 : 0, r.touched > 0 ? 10 : 2, r.dt);
  own.shut = toward(own.shut, closed ? 1 : 0, closed ? 18 : 2, r.dt);
  own.wake = toward(own.wake, awake ? 1 : 0, awake ? 12 : 9, r.dt);
  const free = (1 - own.shut) * (1 - own.wake), joy = own.joy * free, out = ease(leaving / 0.35), pour = ease((leaving - 0.2) / 0.3);
  const strain = own.wake * r.pulse, breath = 0.5 + 0.5 * r.wave(0.14);
  const ajar = 0.38 + 0.08 * breath;
  const open = Math.max(free * (ajar + (1.3 - ajar) * joy), 1.45 * out, strain * (0.6 + 0.05 * r.wave(11)));
  const small = 1 - 0.94 * ease((leaving - 0.5) / 0.45);
  const place = (name: Joint, x = 1, y = x, z = x) => {
    const at = hinges[name];
    r.shift(name, (WAY[0] - at[0]) * (1 - small), (WAY[1] - at[1]) * (1 - small), (WAY[2] - at[2]) * (1 - small));
    r.grow(name, x * small, y * small, z * small);
  };
  const calm = 0.42 + 0.08 * breath, lifted = calm + (0.1 - calm) * Math.max(own.wake, joy, out);
  place('frame'); place('left'); place('right');
  place('lid', 1, lifted + (1 - lifted) * own.shut * (1 - own.wake) * (1 - out), 1);
  place('bolt', Math.max(0.02, own.wake * (1 - ease(leaving / 0.12))), 1, 1);
  const warm = free * (1 - ease(joy * 1.6));
  place('warm', Math.max(0.001, warm, pour * 4.6), Math.max(0.001, warm, pour), 1);
  place('spill', Math.max(0.001, free * (1 + 2.4 * joy), out * 3.4), 1, Math.max(0.001, free * (0.7 + 0.3 * joy), out));
  place('cold', Math.max(0.001, strain), Math.max(0.001, Math.min(1, strain * 2)), 1);
  r.turn('left', 0, open);
  r.turn('right', 0, -open);
  if (awake) {
    r.look(0, 0);
    r.express({ open: 1 - 0.55 * r.pulse, slant: 0.25 + 0.65 * r.pulse, cheek: 0.1 * r.pulse });
  } else r.express(joy > 0.05 ? { slant: 0, open: 1.1, cheek: 0.35 } : { slant: 0 });
  if (leaving > 0 && leaving < 0.8 && r.every(0.16)) r.mote(null, [0, 14, -1], { color: pal('light.hot'), size: 0.7, life: 1, v: [0, 0.5, 0.5], spread: 4, drift: 0.2 });
  else if (r.touched > 0 && r.every(0.25)) r.mote(null, [0, 10, 1], { color: pal('light.hot'), size: 0.7, life: 0.9, v: [0, 0.4, 0.4], spread: 3, drift: 0.15 });
};

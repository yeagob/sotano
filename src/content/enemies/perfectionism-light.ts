import { TX, type ModelPart } from '../../enemies/types';
import { memory, toward } from '../../render/ease';
import type { Motion, Rig } from '../../render/rig';
import { pal } from '../palette';

type Triple = ModelPart['size'];
function box(pos: Triple, size: Triple, color: number, extra: Partial<ModelPart> = {}): ModelPart {
  return {
    pos: [pos[0] * TX, pos[1] * TX, pos[2] * TX],
    size: [size[0] * TX, size[1] * TX, size[2] * TX],
    color, ...extra,
  };
}

const husk = pal('husk.doubt.dark'), seam = pal('husk.doubt.hi');
const glaze = pal('cold.body'), trim = pal('paper.hi'), stone = pal('paper.dark');

const plateAt = (x: number, y: number) => `plate${(y - 8.5) / 4.5 * 2 + (x > 0 ? 1 : 0)}`;

function plate(x: number, y: number, extra: Partial<ModelPart> = {}): ModelPart {
  return box([x, y, 3.5], [4.5, 4, 1.5], glaze, { name: 'plate', joint: plateAt(x, y), ...extra });
}

function side(s: -1 | 1): ModelPart[] {
  return [
    box([s * 2.5, 4.5, 0], [4, 4, 5], seam, { name: s < 0 ? 'legL' : 'legR' }),
    plate(s * 2.5, 8.5), plate(s * 2.5, 13),
    box([s * 6.5, 18, 0], [4, 3.5, 6.5], trim),
    box([s * 6.5, 13, 0], [2.5, 8.5, 4], seam),
    box([s * 1.5, 24.5, 4], [2, 2, 0.5], pal('cold.white'), { name: 'tell', glow: true }),
  ];
}

export const perfectionismLight: ModelPart[] = [
  box([0, 13, 0], [10, 14, 6], husk, { name: 'body' }),
  box([0, 1, 0], [13, 2, 9], stone),
  box([0, 2.5, 0], [11, 1.5, 7.5], trim),
  ...side(-1), ...side(1),
  plate(-2.5, 17.5),
  plate(2.5, 17.5, { rot: [0, 0, -0.16] }),
  box([0, 21, 0], [9, 2.5, 7.5], stone),
  box([0, 24.5, 0], [7.5, 6, 7], trim),
  box([0, 24.5, 3.5], [6, 3, 1], pal('ink.void'), { inlay: true }),
  box([0, 27, 0], [8.5, 1.5, 8], stone),
  box([0, 28.5, 0], [12, 2, 2.5], pal('cold.deep')),
  box([1.5, 28.5, 0], [2, 1, 3], glaze),
  box([-8.5, 13, 2], [1.5, 20, 1], pal('ore.verdigris.base'), { joint: 'rule' }),
];

export const perfectionismJoints: Record<string, [number, number, number]> = {
  ...Object.fromEntries([8.5, 13, 17.5].flatMap(y => [-2.5, 2.5].map(x => [plateAt(x, y), [x * TX, y * TX, 3.5 * TX]]))),
  rule: [-8.5 * TX, 18 * TX, 2 * TX],
};

const CROOKED = plateAt(2.5, 17.5);
const pride = memory({ square: 0, fall: -1, broken: -1, last: 0, health: 0, flash: 0, rattle: 0, bristle: 0, raise: 0, point: 0 });

function drop(r: Rig, joint: string, height: number, since: number, side: number) {
  const land = Math.sqrt((height - 0.75) / 90), k = Math.min(1, since / land);
  r.shift(joint, side * 2 * k, (0.75 - height) * k * k, 5 * k);
  r.turn(joint, -Math.PI / 2 * k, 0, side * 0.5 * k);
}

export const perfectionismMotion: Motion = r => {
  const p = pride(r), hit = r.flash > p.flash;
  if (hit && !r.allied && p.broken < 0 && r.health < p.health - 1e-4) p.broken = 0;
  p.health = r.health;
  p.flash = r.flash;
  if (p.last >= 1 && r.pulse < 0.05 && p.broken < 0) p.fall = 0;
  p.last = r.pulse;
  p.rattle = hit ? 1 : toward(p.rattle, 0, 7, r.dt);

  const warns = r.pulse < 1 ? Math.min(1, r.pulse * 1.6) : 0;
  p.raise = toward(p.raise, warns, warns ? 18 : 30, r.dt);
  p.point = toward(p.point, r.pulse >= 1 ? 1 : 0, 24, r.dt);
  r.turn('rule', 0.5 * p.raise - 0.35 * p.point);
  r.shift('rule', 0, 7 * p.raise + 2 * p.point, 0);

  if (p.broken >= 0) {
    p.broken += r.dt;
    for (let i = 0; i < 6; i++) {
      const since = p.broken - 0.07 * (5 - i), gone = Math.max(0.001, Math.min(1, (1.7 - since) / 0.25));
      if (since > 0) drop(r, `plate${i}`, 8.5 + 4.5 * Math.floor(i / 2), since, i % 2 ? 1 : -1);
      r.grow(`plate${i}`, gone);
    }
    return;
  }

  p.square = toward(p.square, r.pulse, 14, r.dt);
  if (p.fall >= 0) p.fall += r.dt;
  if (p.fall > 1.4) p.fall = -1;
  const bristle = r.pulse < 1 ? r.pulse : 0;
  p.bristle = toward(p.bristle, bristle, bristle ? 20 : 40, r.dt);
  for (let i = 0; i < 6; i++) {
    const open = Math.max(0, Math.min(1, p.bristle * 2 - 0.5 * Math.floor(i / 2)));
    const crooked = i === 5 ? 0.16 * p.square : 0;
    r.turn(`plate${i}`, -0.75 * open, 0, crooked + (i === 5 ? 0.4 : 0.12) * p.rattle * r.wave(8, i / 6));
    r.shift(`plate${i}`, 0, 0, 0.8 * open);
  }
  if (p.fall < 0) return;
  const back = Math.max(0, Math.min(1, (p.fall - 1) / 0.3)), hung = back * back * (3 - 2 * back);
  drop(r, CROOKED, 17.5, p.fall * (1 - hung), 1);
};

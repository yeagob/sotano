import { TX, type ModelPart } from '../../enemies/types';
import { downpourLight } from '../bosses/downpour-light';
import { hoardLight } from '../bosses/hoard-light';
import { inertiaLight } from '../bosses/inertia-light';
import { insatiableLight } from '../bosses/insatiable-light';
import { overwhelmLight } from '../bosses/overwhelm-light';
import { box } from '../bosses/resistance-light';
import { thresholdGuardianLight } from '../bosses/threshold-guardian-light';
import { pal, type PalToken } from '../palette';

type Finish = { model: ModelPart[]; tint: number };
type Remap = Partial<Record<PalToken, PalToken>>;
type Voxel = ModelPart['size'];
const crystal = (at: Voxel, size: Voxel, color: PalToken, extra?: Partial<ModelPart>) => box(at, size, pal(color), extra);

function mouth(x: number, y: number, z: number, width: number, rise: number, thickness: number, color: PalToken = 'ink.void'): ModelPart[] {
  const centre = width * .55, run = width * .225;
  const length = Math.hypot(run, rise);
  const angle = Math.atan2(rise, run);
  // Sink the middle into the face. The two rising cuts overlap it without sharing its front plane.
  return [
    crystal([x, y, z - .23], [centre, thickness, .6], color),
    crystal([x - centre / 2 - run / 2 + .12, y + rise / 2, z], [length + .2, thickness, .6], color, { rot: [0, 0, -angle] }),
    crystal([x + centre / 2 + run / 2 - .12, y + rise / 2, z], [length + .2, thickness, .6], color, { rot: [0, 0, angle] }),
  ];
}

const at = (p: ModelPart, x: number, y: number, z: number) =>
  p.pos.every((v, i) => Math.abs(v / TX - [x, y, z][i]!) < .001);
const reshape = (p: ModelPart, pos: Voxel, size: Voxel, rot?: Voxel): ModelPart => ({
  ...p, pos: pos.map(v => v * TX) as Voxel, size: size.map(v => v * TX) as Voxel,
  ...(rot && { rot }),
});

function finish(source: readonly ModelPart[], tint: PalToken, remap: Remap, accents: ModelPart[]): Finish {
  const tones = new Map(Object.entries(remap).map(([from, to]) => [pal(from as PalToken), pal(to)]));
  const model = source.map(p => ({ ...p, color: p.glow || p.inlay ? p.color : tones.get(p.color) ?? p.color }));
  return { model: [...model, ...accents], tint: pal(tint) };
}

const stone = 'el.water.fog';
const blue = 'el.water.body';
const rim = 'el.water.surface';
const black = 'ink.void';
const diamond: Voxel = [0, 0, Math.PI / 4];

const resistance: Finish = {
  tint: pal('el.water.foam'),
  model: [
    crystal([0, 16.3, -1.7], [24.35, 18.3, 9.3], stone, { name: 'body' }),
    crystal([0, 11.44, -6.76], [22.5, 2.46, 1.24], blue),
    crystal([0, 20.72, -6.84], [22.2, 2.24, 1.27], blue),
    crystal([0, 16.25, -6.66], [1.24, 6.24, 1.13], rim),
    crystal([0, 24.38, -.50], [28.05, 3, 13.68], blue, { joint: 'lintel' }),
    crystal([0, 26.55, -.42], [29.02, 1.85, 14.05], rim, { joint: 'lintel' }),
    crystal([0, 27.77, -.92], [24.6, .89, 12.12], stone, { joint: 'lintel' }),
    crystal([0, 26.82, 6.38], [4.2, 2.7, 1.41], blue, { joint: 'lintel', rot: [0, 0, .24] }),
    crystal([0, 16.50, 7.65], [6.21, 6.21, 1.96], black, { joint: 'lock', rot: diamond, inlay: true }),
    crystal([0, 16.50, 8.69], [4.91, 4.91, 1.48], rim, { joint: 'lock', rot: diamond }),
    crystal([0, 16.50, 9.58], [3.28, 3.28, .97], stone, { joint: 'lock', rot: diamond }),
    crystal([0, 16.90, 10.06], [1.53, 1.40, .64], black, { joint: 'lock', inlay: true }),
    crystal([.04, 15.78, 10.21], [.67, 1.22, .72], black, { joint: 'lock', inlay: true }),
    crystal([0, 10.88, 6.46], [.78, 6.36, .71], rim, { name: 'core', eye: false, glow: true }),
    ...[-1, 1].flatMap(sign => {
      const leg = sign < 0 ? 'legL' : 'legR';
      return [
        crystal([sign * 8.15, 8.93, -.62], [6.02, 15.2, 4.26], stone, { name: leg }),
        crystal([0, 3.02 - 8.93, -.10], [7.24, 4.36, 8.32], blue, { parent: leg }),
        crystal([sign * .16, 1.43 - 8.93, .92], [8.25, 2.14, 8.88], rim, { parent: leg }),
        crystal([0, .66 - 8.93, .97], [7.72, 1, 9.33], stone, { parent: leg }),
        crystal([sign * 5.25, 15.91, 1.85], [10.23, 16.9, 8.11], blue),
        crystal([sign * 5.62, 14.42, 6.28], [7.58, 9.69, 1.36], stone),
        crystal([sign * 5.63, 14.36, 7.06], [6.79, 8.86, .99], blue),
        crystal([sign * 12.01, 15.89, -.70], [3.52, 16.08, 12.69], blue),
        crystal([sign * 12.08, 9.03, -.57], [4.17, 2.59, 14.14], stone),
        crystal([sign * 12.19, 22.64, .01], [4.15, 2.31, 13.72], rim),
        crystal([sign * 12.15, 15.23, 6.31], [2.49, 11.14, 1.15], rim),
        crystal([sign * 12.22, 15.04, 6.95], [.94, 8.91, .54], stone),
        crystal([sign * 5.94, 21.21, 6.52], [6.56, 4.68, 2.22], black, { inlay: true }),
        crystal([sign * 5.94, 21.66, 7.74], [4.6, 3.0, .72], 'cold.white', { name: 'tell', glow: true }),
        crystal([sign * 6.10, 24.00, 7.09], [6.22, .78, 1.62], rim, { rot: [0, 0, .10 * sign] }),
      ];
    }),
  ],
};

const inertia = finish(inertiaLight.filter(p => !at(p, 1, 9.5, 11.5)).map(p => {
  if (p.name === 'tell') return reshape(p, [p.pos[0] / TX, 15.15, 12.82], [4.4, 2.8, .8]);
  if (p.inlay) return reshape(p, [p.pos[0] / TX, 15.4, 11.5], [7, 5.7, 2]);
  if (p.joint === 'brow') return reshape(p, [p.pos[0] / TX, 19.65, 12], [7, 2, 3.6], [0, 0, .08 * Math.sign(p.pos[0])]);
  return p;
}), 'living.glow', {
  'mat.oldbark.base': 'living.dark', 'mat.oldbark.dark': 'mat.oldbark.dark',
  'mat.oldbark.hi': 'mat.ashlar.base', 'mat.leaf.base': 'living.base', 'mat.leaf.hi': 'living.hi',
  'mat.youngleaf.base': 'living.hi', 'mat.youngleaf.hi': 'living.glow',
}, [
  crystal([-4, 26.5, 2.5], [10, 2, 7], 'mat.ashlar.hi', { joint: 'cap', rot: [.03, .17, -.13] }),
  crystal([4.75, 28.7, -3.2], [6, 1.35, 8], 'living.glow', { joint: 'cap', rot: [.08, .08, .16] }),
  crystal([-8, 23.8, 6.7], [3.7, 2.5, 4], 'living.hi', { rot: [0, -.15, -.4] }),
  crystal([-11.85, 14.2, -.8], [1.2, 5.5, 7], 'mat.ashlar.hi', { rot: [.12, 0, -.23] }),
  crystal([-4.4, 34.0, .3], [3.1, 1.55, 2.5], 'living.glow', { joint: 'sprout', rot: [0, .1, .2] }),
  ...mouth(0, 9.6, 12.45, 8.6, 1.9, 1.25),
]);

const insatiable = finish(insatiableLight.map(p => {
  // The jaw rises over three texels and reaches z = 15.5 during the inhale.
  if (p.name === 'core') return reshape(p, [Math.sign(p.pos[0]) * 5.1, 15.7, 15.95], [5, 3.2, .8]);
  if (p.color === pal('bone.dim')) {
    const x = p.pos[0] / TX, y = p.pos[1] / TX;
    return reshape(p, [x, y > 6 ? 9.6 : 5.69 + Math.abs(x) * .19, 14.2], [p.size[0] / TX, 1.6, 1.5]);
  }
  if (at(p, 0, 7.5, 12.5)) return reshape(p, [0, 7.65, 13.12], [18, 8.2, 1.5]);
  return p;
}), 'bone.paper', {
  'mat.darkbrick.base': 'mat.obsidian.hi', 'mat.darkbrick.dark': 'mat.obsidian.dark',
  'mat.darkbrick.hi': 'mat.slate.base', 'brass.base': 'brass.hi',
  'brass.hi': 'copper.hi', 'mat.crate.base': 'mat.wetbrick.hi', 'mat.stone.base': 'mat.obsidian.accent',
}, [
  crystal([0, 24.75, 13.1], [29, 1.55, 2.55], 'copper.hi', { rot: [0, 0, .014] }),
  crystal([0, 24.75, -13.1], [28.1, 1.55, 2.2], 'brass.hi', { rot: [0, 0, -.018] }),
  crystal([3.8, 26.5, 1.3], [6, 3, 6.5], 'el.water.surface', { rot: [.15, .41, -.27], joint: 'meal' }),
  crystal([7, 28.6, 1], [4, 3, 4], 'el.water.foam', { rot: [.29, .41, -.31], joint: 'meal' }),
  crystal([-7.8, 24, -4.05], [4, 3.6, 5.7], 'mat.obsidian.accent', { rot: [0, .25, .48], joint: 'meal' }),
  crystal([13.9, 15.4, 3.6], [1.45, 5.4, 8], 'copper.hi', { rot: [.22, 0, .16] }),
  crystal([-13.1, 13.6, -6.9], [1.4, 6, 4.8], 'mat.slate.hi', { rot: [-.27, 0, -.20] }),
  ...[-1, 1].map(sign => crystal([sign * 5.1, 15.7, 14.46], [8, 4.18, 2.48], 'ink.void', { inlay: true })),
  ...mouth(0, 3.99, 14.28, 16, 2.46, 1.4, 'ink.void'),
]);

const downpour = finish(downpourLight.map(p => {
  if (p.name === 'tell') return reshape(p, [p.pos[0] / TX, 24, 15.04], [4.3, 3, .7]);
  if (p.inlay) return reshape(p, [p.pos[0] / TX, 24, 13.52], [8.8, 5.5, 2.47]);
  if (at(p, -6.5, 27, 14) || at(p, 6.5, 27, 14))
    return reshape(p, [p.pos[0] / TX, 28.1, 14], [9, 1.6, 3], [0, 0, Math.sign(p.pos[0]) * .15]);
  if (p.joint === 'tear') return reshape(p, [-10.2, 21.1 - (p.size[1] > 4 * TX ? 1.5 : 3.9), 13.5], [2, 2.4, 1.7]);
  return p;
}), 'el.water.foam', {
  'cloth.base': 'el.water.body', 'cloth.cuff': 'cloth.cuff',
  'cloth.hi': 'el.water.surface', 'cold.rim': 'cold.body',
}, [
  crystal([-4.95, 34, -4.3], [7.7, 2.4, 7.5], 'el.water.foam', { joint: 'crown', rot: [.05, .2, -.06] }),
  crystal([6.7, 31.7, 1.8], [8.2, 3.2, 10.3], 'cold.rim', { joint: 'crown', rot: [.1, -.08, -.2] }),
  crystal([1.3, 25.8, -15.25], [12.4, 3.7, 1.45], 'el.water.surface', { joint: 'crown', rot: [.06, -.06, .16] }),
  crystal([7.4, 19.3, -3.9], [2.8, 4, 2.9], 'el.water.foam', { rot: [.2, 0, .32] }),
  crystal([-4.5, 16.8, -8], [1.8, 4, 1.8], 'el.water.surface', { rot: [0, 0, -.24] }),
  crystal([0, 20.25, 12.83], [12.4, 3.2, 2.65], 'el.water.body'),
  ...mouth(0, 19.83, 14.74, 8.6, 1.26, 1.15, 'el.water.foam'),
]);

const hoard = finish(hoardLight.map(p => {
  if (p.name === 'core') return reshape(p, [Math.sign(p.pos[0]) * 3.75, 21.6, 10.41], [4.25, 2.8, .8]);
  if (p.inlay) return reshape(p, [0, 21.55, 9], [14.2, 6, 2.1]);
  return p;
}), 'el.water.foam', {
  'husk.doubt.dark': 'mat.obsidian.dark', 'mat.deepstone.hi': 'mat.slate.base',
  'cold.deep': 'cold.deep', 'cold.rim': 'el.water.surface',
  'mat.crate.base': 'mat.wetbrick.base', 'mat.crate.hi': 'mat.ashlar.hi',
  'mat.stone.base': 'mat.obsidian.hi',
}, [
  crystal([-9.7, 12.1, 10.6], [7, 1.45, 3.2], 'el.water.surface', { joint: 'crate', rot: [.1, 0, .17] }),
  crystal([9.7, 14.25, -9.75], [6, 1.5, 5.15], 'mat.ashlar.hi', { rot: [.08, -.16, -.25] }),
  crystal([7.9, 9.3, 12.3], [6, 2.7, 2.75], 'el.water.surface', { joint: 'roll', rot: [.14, .09, .12] }),
  crystal([-4.55, 29.8, -2.35], [5.8, 4, 7.3], 'el.water.surface', { joint: 'load', rot: [.11, .26, -.28] }),
  crystal([3.4, 31.55, -.8], [3.5, 3.4, 5.25], 'el.water.foam', { joint: 'load', rot: [.1, -.2, .29] }),
  crystal([12.0, 18.05, .9], [4.7, 3.5, 5.7], 'mat.obsidian.accent', { rot: [.14, -.19, -.19] }),
  ...mouth(0, 18.35, 10.43, 7.5, 1.1, 1.05, 'cold.body'),
]);

const overwhelm = finish(overwhelmLight.map(p => {
  if (p.name === 'tell') return reshape(p, [p.pos[0] / TX, 22.8, 1.85], [4.0, 3, .7]);
  if (at(p, -9, 22.5, .5) || at(p, -.5, 22, .5))
    return reshape(p, [p.pos[0] / TX, 22.6, .5], [7.6, 6, 2.2]);
  if (at(p, -4.5, 12.5, 0)) return reshape(p, [-4.5, 11.65, 0], [9.5, 4.7, 1.5]);
  if (p.name === 'core' && p.eye === false) return reshape(p, [-4.5, 10.7, .85], [5.4, .9, .9]);
  return p;
}), 'cold.white', {
  'el.water.body': 'el.water.fog', 'el.water.surface': 'mat.wetbrick.hi',
  'el.water.foam': 'el.water.foam', 'paper.base': 'paper.base', 'paper.hi': 'paper.hi',
}, [
  crystal([-9.8, 38.1, 6.9], [8.8, 2.55, 5.3], 'el.water.foam', { joint: 'crest', rot: [.32, .19, -.12] }),
  crystal([.5, 39.9, 4.85], [9.05, 1.7, 6.05], 'cold.white', { joint: 'crest', rot: [.31, -.04, .1] }),
  crystal([-6.1, 35.6, 10.75], [9.6, 2, 2.25], 'el.water.surface', { joint: 'crest', rot: [.25, -.09, -.12] }),
  crystal([-12.8, 29.5, -2.2], [4.1, 6.6, 2.4], 'el.water.surface', { rot: [0, .09, -.19] }),
  crystal([8.9, 20.9, -.3], [4.45, 4.7, 3.25], 'el.water.surface', { rot: [.21, -.13, -.28] }),
  crystal([4, 9.2, -13], [14, 2.1, 1.65], 'el.water.surface', { rot: [0, -.04, .26] }),
  crystal([-5.8, 2.5, 10], [8.3, 1.8, 1.65], 'cold.body', { rot: [.16, -.13, -.12] }),
  ...mouth(-4.5, 10.7, 1.68, 9, 2.45, 1.5, 'el.water.foam'),
]);

const thresholdGuardian = finish(thresholdGuardianLight.map(p => {
  if (p.name === 'tell') return reshape(p, [Math.sign(p.pos[0]) * 2.7, 30.25, 6.85], [3.5, 2.6, .8]);
  if (p.inlay) return reshape(p, [0, 30.1, 5.55], [10.5, 5.65, 2]);
  if (at(p, 0, 28, 5.25)) return reshape(p, [0, 27.1, 5.1], [1.6, 1.6, 2]);
  return p;
}), 'bone.paper', {
  'limestone.base': 'cold.rim', 'limestone.dark': 'limestone.dark', 'limestone.hi': 'limestone.hi',
  'iron.dark': 'el.water.body', 'mat.deepstone.base': 'cold.deep',
}, [
  ...[-1, 1].flatMap(sign => [
    crystal([sign * 11.0, 17.8, 3.7], [3.8, 15.25, 2.35], 'el.water.surface', { rot: [0, -.08 * sign, .09 * sign] }),
    crystal([sign * 10.8, 27.55, 3.2], [3.45, 11.15, 2.75], 'cold.body', { rot: [0, .11 * sign, -.11 * sign] }),
    crystal([sign * 10.1, 37.6, 4.75], [5.1, 3.55, 2.1], 'el.water.surface', { rot: [0, .12 * sign, .12 * sign] }),
  ]),
  crystal([-.1, 42.8, .83], [25.4, 1.5, 10.5], 'cold.body', { rot: [.02, .02, -.027] }),
  crystal([0, 40.55, 5.55], [5.45, 3.2, 1.75], 'el.water.surface', { rot: [0, 0, -.16] }),
  crystal([0, 16.0, 1.25], [11.55, 1.05, .85], 'cold.body', { joint: 'gate' }),
  crystal([10.3, 19.15, 14.0], [5.5, 3.7, 1.45], 'cold.body', { joint: 'hand', rot: [.09, -.08, .17] }),
  ...mouth(0, 25.55, 5.95, 7.6, 1.45, 1.1, 'bone.paper'),
]);

export const prismaBosses1: Record<string, Finish> = {
  resistance, inertia, insatiable, downpour, hoard, overwhelm, 'threshold-guardian': thresholdGuardian,
};

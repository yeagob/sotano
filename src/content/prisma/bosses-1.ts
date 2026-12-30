import type { ModelPart } from '../../enemies/types';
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
    crystal([0, 16.41, -6.66], [1.24, 7.36, 1.13], rim),
    crystal([0, 24.38, -.50], [28.05, 3, 13.68], blue, { joint: 'lintel' }),
    crystal([0, 26.55, -.63], [29.02, 1.85, 14.05], rim, { joint: 'lintel' }),
    crystal([0, 27.77, -.92], [24.6, .89, 12.12], stone, { joint: 'lintel' }),
    crystal([0, 26.82, 6.38], [4.2, 2.7, 1.41], blue, { joint: 'lintel', rot: [0, 0, .24] }),
    crystal([0, 16.50, 7.61], [6.21, 6.21, 2.04], black, { joint: 'lock', rot: diamond, inlay: true }),
    crystal([0, 16.50, 8.69], [4.91, 4.91, 1.48], rim, { joint: 'lock', rot: diamond }),
    crystal([0, 16.50, 9.58], [3.28, 3.28, .97], stone, { joint: 'lock', rot: diamond }),
    crystal([0, 16.90, 10.06], [1.53, 1.40, .64], black, { joint: 'lock', inlay: true }),
    crystal([.04, 15.78, 10.13], [.67, 1.22, .72], black, { joint: 'lock', inlay: true }),
    crystal([0, 10.88, 6.46], [.78, 6.36, .71], rim, { name: 'core', eye: false, glow: true }),
    ...[-1, 1].flatMap(sign => {
      const leg = sign < 0 ? 'legL' : 'legR';
      return [
        crystal([sign * 8.15, 8.93, -.62], [6.02, 15.2, 4.26], stone, { name: leg }),
        crystal([0, 3.02 - 8.93, -.10], [7.24, 4.36, 8.32], blue, { parent: leg }),
        crystal([sign * .16, 1.32 - 8.93, .79], [8.25, 2.30, 9.02], rim, { parent: leg }),
        crystal([0, .66 - 8.93, .97], [7.72, 1, 9.33], stone, { parent: leg }),
        crystal([sign * 5.25, 15.76, 1.85], [10.23, 17.4, 8.11], blue),
        crystal([sign * 5.62, 14.89, 6.28], [7.58, 10.66, 1.36], stone),
        crystal([sign * 5.63, 14.92, 7.06], [6.79, 9.85, .99], blue),
        crystal([sign * 12.01, 15.89, -.67], [3.52, 16.08, 13.02], blue),
        crystal([sign * 12.08, 9.03, -.57], [4.17, 2.59, 14.14], stone),
        crystal([sign * 12.19, 22.64, -.42], [4.15, 2.31, 13.48], rim),
        crystal([sign * 12.15, 15.23, 6.31], [2.49, 11.14, 1.15], rim),
        crystal([sign * 12.22, 15.04, 6.95], [.94, 8.91, .54], stone),
        crystal([sign * 5.94, 21.21, 6.54], [5.64, 3.31, 1.86], black, { inlay: true }),
        crystal([sign * 5.94, 21.46, 7.68], [2, 2, .48], 'cold.white', { name: 'tell', glow: true }),
        crystal([sign * 6.10, 23.06, 7.09], [6.22, .98, 1.62], rim, { rot: [0, 0, -.071 * sign] }),
      ];
    }),
  ],
};

const inertia = finish(inertiaLight, 'living.glow', {
  'mat.oldbark.base': 'living.dark', 'mat.oldbark.dark': 'mat.oldbark.dark',
  'mat.oldbark.hi': 'mat.ashlar.base', 'mat.leaf.base': 'living.base', 'mat.leaf.hi': 'living.hi',
  'mat.youngleaf.base': 'living.hi', 'mat.youngleaf.hi': 'living.glow',
}, [
  crystal([-4, 26.5, 2.5], [10, 2, 7], 'mat.ashlar.hi', { joint: 'cap', rot: [.03, .17, -.13] }),
  crystal([4.75, 28.7, -3.2], [6, 1.35, 8], 'living.glow', { joint: 'cap', rot: [.08, .08, .16] }),
  crystal([9.5, 23.9, -4.25], [5.6, 1.7, 5], 'living.hi', { rot: [0, .18, -.35] }),
  crystal([-8, 23.8, 6.7], [3.7, 2.5, 4], 'living.hi', { rot: [0, -.15, -.4] }),
  crystal([-11.85, 14.2, -.8], [1.2, 5.5, 7], 'mat.ashlar.hi', { rot: [.12, 0, -.23] }),
  crystal([-4.4, 34.0, .3], [3.1, 1.55, 2.5], 'living.glow', { joint: 'sprout', rot: [0, .1, .2] }),
]);

const insatiable = finish(insatiableLight, 'bone.paper', {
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
]);

const downpour = finish(downpourLight, 'el.water.foam', {
  'cloth.base': 'el.water.body', 'cloth.cuff': 'cloth.cuff',
  'cloth.hi': 'el.water.surface', 'cold.rim': 'cold.body',
}, [
  crystal([-4.95, 34, -4.3], [7.7, 2.4, 7.5], 'el.water.foam', { joint: 'crown', rot: [.05, .2, -.06] }),
  crystal([6.7, 31.7, 1.8], [8.2, 3.2, 10.3], 'cold.rim', { joint: 'crown', rot: [.1, -.08, -.2] }),
  crystal([-12.9, 26.8, -5.3], [5.1, 2.1, 8.1], 'cold.rim', { joint: 'crown', rot: [.16, .08, .19] }),
  crystal([1.3, 25.8, -15.25], [12.4, 3.7, 1.45], 'el.water.surface', { joint: 'crown', rot: [.06, -.06, .16] }),
  crystal([7.4, 19.3, -3.9], [2.8, 4, 2.9], 'el.water.foam', { rot: [.2, 0, .32] }),
  crystal([-4.5, 16.8, -8], [1.8, 4, 1.8], 'el.water.surface', { rot: [0, 0, -.24] }),
]);

const hoard = finish(hoardLight, 'el.water.foam', {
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
]);

const overwhelm = finish(overwhelmLight, 'cold.white', {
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
]);

const thresholdGuardian = finish(thresholdGuardianLight, 'bone.paper', {
  'limestone.base': 'cold.rim', 'limestone.dark': 'limestone.dark', 'limestone.hi': 'limestone.hi',
  'iron.dark': 'el.water.body', 'mat.deepstone.base': 'cold.deep',
}, [
  ...[-1, 1].flatMap(sign => [
    crystal([sign * 11.0, 17.8, 3.7], [3.8, 15.25, 2.35], 'el.water.surface', { rot: [0, -.08 * sign, .09 * sign] }),
    crystal([sign * 10.8, 27.55, 3.2], [3.45, 11.15, 2.75], 'cold.body', { rot: [0, .11 * sign, -.11 * sign] }),
    crystal([sign * 10.1, 37.6, 4.75], [5.1, 3.55, 2.1], 'el.water.surface', { rot: [0, .12 * sign, .12 * sign] }),
  ]),
  crystal([-.1, 42.8, 1.0], [25.4, 1.5, 10.5], 'cold.body', { rot: [.02, .02, -.027] }),
  crystal([0, 40.55, 5.55], [5.45, 3.2, 1.75], 'el.water.surface', { rot: [0, 0, -.16] }),
  crystal([0, 16.0, 1.25], [11.55, 1.05, .85], 'cold.body', { joint: 'gate' }),
  crystal([10.3, 19.15, 14.0], [5.5, 3.7, 1.45], 'cold.body', { joint: 'hand', rot: [.09, -.08, .17] }),
]);

export const prismaBosses1: Record<string, Finish> = {
  resistance, inertia, insatiable, downpour, hoard, overwhelm, 'threshold-guardian': thresholdGuardian,
};

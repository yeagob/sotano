import { TX, type ModelPart } from '../../enemies/types';
import { pal, type PalToken } from '../palette';
import margin from '../enemies/margin';
import perfectionism from '../enemies/perfectionism';
import resentment from '../enemies/resentment';
import rumination from '../enemies/rumination';
import scarcity from '../enemies/scarcity';
import secondGuessing from '../enemies/second-guessing';
import undertow from '../enemies/undertow';
import noise from '../enemies/noise';
import backlog from '../enemies/backlog';
import dogma from '../enemies/dogma';
import reactivity from '../enemies/reactivity';
import shoulds from '../enemies/shoulds';
import sulk from '../enemies/sulk';

type Triple = ModelPart['size'];
type Glaze = readonly [from: PalToken, to: PalToken];
type PrismaFinish = { model: ModelPart[]; tint: number };

function cut(pos: Triple, size: Triple, dye: PalToken, rot?: Triple): ModelPart {
  return {
    pos: [pos[0] * TX, pos[1] * TX, pos[2] * TX],
    size: [size[0] * TX, size[1] * TX, size[2] * TX],
    color: pal(dye),
    ...(rot && { rot }),
  };
}

function glaze(model: readonly ModelPart[], tint: PalToken, hues: readonly Glaze[], cuts: readonly ModelPart[]): PrismaFinish {
  const tones = new Map(hues.map(([from, to]) => [pal(from), pal(to)]));
  return {
    model: [
      ...model.map(p => p.glow || p.inlay ? p : { ...p, color: tones.get(p.color) ?? p.color }),
      ...cuts,
    ],
    tint: pal(tint),
  };
}

export const prismaProjections2: Record<string, PrismaFinish> = {
  margin: glaze(margin.model, 'cold.body', [
    ['paper.base', 'cold.rim'], ['cold.deep', 'el.water.body'],
    ['mat.darkbrick.hi', 'el.water.surface'], ['ore.verdigris.hi', 'el.water.foam'],
  ], [
    cut([4.75, 12, 0.5], [2, 4, 2], 'el.water.surface', [0.12, -0.15, -0.32]),
    cut([6.55, 17.36, 0], [1.5, 3.5, 2], 'cold.body', [-0.08, -0.24, -0.40]),
    cut([-2.7, 18.5, -2.05], [1, 7, 1], 'el.water.foam', [-0.12, 0.06, 0.05]),
  ]),
  perfectionism: glaze(perfectionism.model, 'cold.body', [
    ['husk.doubt.dark', 'cold.deep'], ['husk.doubt.hi', 'el.water.body'],
    ['cold.body', 'el.water.surface'], ['ore.verdigris.base', 'ore.verdigris.hi'],
  ], [
    cut([-6.5, 18.6, -2.25], [2.4, 2.4, 3.5], 'el.water.surface', [0.26, 0.19, 0.4]),
    cut([6.5, 18.7, -2.25], [2.4, 2.4, 3.5], 'cold.body', [0.26, -0.19, -0.58]),
    cut([0.75, 13.5, -3.25], [1.5, 8, 1], 'el.water.surface', [-0.12, 0, -0.32]),
  ]),
  resentment: glaze(resentment.model, 'el.water.foam', [
    ['mat.cavemoss.base', 'ore.verdigris.dark'], ['mat.cavemoss.hi', 'ore.verdigris.base'],
    ['ore.lead.base', 'cold.deep'], ['cold.rim', 'ore.verdigris.hi'],
  ], [
    cut([-4.8, 8, -2.6], [3, 5, 4], 'ore.verdigris.base', [-0.21, 0.22, 0.45]),
    cut([-5.95, 10.1, -3.1], [1.5, 3, 2.5], 'ore.verdigris.hi', [-0.32, 0.21, 0.49]),
    cut([0.45, 5.2, 6.58], [6.8, 0.65, 1.15], 'el.water.surface', [0.03, -0.02, 0.12]),
  ]),
  rumination: glaze(rumination.model, 'cold.body', [
    ['mat.rubble.base', 'el.water.body'], ['mat.rubble.hi', 'el.water.surface'],
    ['bone.faded', 'cold.body'], ['bone.dim', 'ore.tin.hi'],
  ], [
    cut([-6.8, 6.1, -1.7], [3.7, 1.3, 4], 'cold.body', [-0.20, 0.12, 0.20]),
    cut([-4.4, 2.5, -2.14], [4, 1.1, 4.5], 'el.water.surface', [0.23, -0.17, 0.29]),
    cut([4.2, 4.0, -1.6], [2.8, 1.1, 3.9], 'el.water.foam', [0.08, 0.07, -0.36]),
  ]),
  scarcity: glaze(scarcity.model, 'el.water.foam', [
    ['mat.dirt.base', 'ore.verdigris.dark'], ['mat.dirt.hi', 'el.water.surface'],
    ['limestone.base', 'el.water.body'], ['limestone.hi', 'ore.verdigris.hi'],
  ], [
    cut([-1, 4, 6.2], [1.25, 2, 1.25], 'el.water.surface', [0.20, 0.15, 0.22]),
    cut([0.2, 4.35, 6.9], [1.15, 2.6, 1.15], 'el.water.foam', [-0.16, 0.24, -0.17]),
    cut([2.2, 3.95, 5.6], [1, 1.65, 1], 'ore.verdigris.hi', [0.20, 0.33, -0.45]),
  ]),
  'second-guessing': glaze(secondGuessing.model, 'cold.body', [
    ['mat.darkbrick.hi', 'husk.distraction.dark'], ['cold.deep', 'el.water.body'],
    ['bone.dim', 'husk.distraction.hi'], ['bone.faded', 'el.water.surface'],
  ], [
    cut([-3.65, 25.25, 0.9], [4, 0.85, 1], 'husk.distraction.hi', [0.12, -0.1, 0.1]),
    cut([3.5, 22.25, 1.49], [3.8, 0.85, 1], 'el.water.foam', [-0.2, 0.05, -0.1]),
    cut([0, 21.86, 1.28], [2.3, 2.3, 1.4], 'cold.body', [0.08, 0, Math.PI / 4]),
  ]),
  undertow: glaze(undertow.model, 'el.water.foam', [
    ['paper.hi', 'cold.body'], ['el.water.surface', 'ore.verdigris.hi'],
    ['el.water.foam', 'el.water.surface'],
  ], [
    cut([7.4, 8.6, -1.2], [3.2, 1.7, 3.1], 'el.water.foam', [0.1, -0.35, -0.3]),
    cut([8.81, 6.3, -1.2], [1.65, 3.4, 2.2], 'el.water.surface', [0.08, 0.1, 0.30]),
    cut([9.15, 3.0, -0.6], [1.35, 3.6, 2.6], 'ore.verdigris.hi', [0.2, 0.12, 0.35]),
  ]),
  noise: glaze(noise.model, 'cold.body', [
    ['brass.hi', 'husk.distraction.dark'], ['cold.body', 'el.water.surface'],
    ['cold.dim', 'husk.distraction.base'], ['cold.rim', 'el.water.body'],
  ], [
    cut([2.5, 8.75, 0.5], [1.1, 1.7, 1.1], 'el.water.foam', [0.1, -0.15, -0.35]),
    cut([-1.74, 6.41, 0.5], [1.2, 2.4, 1.2], 'husk.distraction.hi', [-0.15, 0.12, 0.5]),
  ]),
  backlog: glaze(backlog.model, 'el.water.foam', [
    ['mat.darkbrick.base', 'el.water.body'], ['mat.darkbrick.dark', 'cold.deep'],
    ['brass.hi', 'ore.verdigris.base'], ['brass.base', 'ore.verdigris.hi'],
    ['mat.bough.base', 'el.water.surface'],
  ], [
    cut([4, 23.45, -1.4], [3.4, 2.6, 3.2], 'el.water.surface', [0.18, 0.35, -0.25]),
    cut([3.1, 24.7, -1.4], [1.7, 2.8, 1.7], 'el.water.foam', [0.1, 0.33, -0.24]),
    cut([-4.1, 23.9, -3.3], [3.4, 2.6, 1.3], 'cold.body', [0, -0.21, 0.3]),
  ]),
  dogma: glaze(dogma.model, 'cold.body', [
    ['limestone.dark', 'cold.deep'], ['limestone.base', 'el.water.body'],
    ['limestone.hi', 'cold.rim'], ['living.base', 'ore.verdigris.base'],
  ], [
    cut([-5.6, 34.0, 2.7], [2.25, 8.1, 1.6], 'el.water.surface', [0.08, 0.1, 0.12]),
    cut([-4.12, 39.6, -0.55], [2.65, 4.7, 2.2], 'cold.body', [0.12, -0.2, -0.25]),
    cut([4.1, 23.3, -4.25], [1.45, 5.7, 1.6], 'ore.verdigris.hi', [0.32, 0.14, 0.32]),
  ]),
  reactivity: glaze(reactivity.model, 'el.water.foam', [
    ['el.ember.dead', 'husk.distraction.dark'], ['el.lava.crust2', 'cold.deep'],
    ['iron.base', 'el.water.body'], ['living.hi', 'ore.verdigris.hi'],
  ], [
    cut([2.6, 12.65, -4.2], [1.45, 3.8, 1.6], 'ore.verdigris.base', [0.05, 0.15, -0.12]),
    cut([4.6, 14.15, -4.12], [3.2, 1.35, 1.6], 'ore.verdigris.hi', [0.11, 0.2, 0.37]),
    cut([1.5, 12.9, -4.15], [2.5, 1.25, 1.2], 'el.water.surface', [-0.08, -0.1, -0.4]),
  ]),
  shoulds: glaze(shoulds.model, 'cold.body', [
    ['cold.deep', 'el.water.body'], ['mat.bough.base', 'husk.distraction.dark'],
    ['mat.bough.hi', 'cold.rim'], ['cold.dim', 'el.water.surface'],
  ], [
    cut([-6.9, 6.65, -1.51], [1.6, 3.3, 1.25], 'el.water.foam', [-0.12, 0.1, 0.22]),
    cut([7.1, 6.55, -1.52], [1.6, 2.7, 1.25], 'husk.distraction.hi', [-0.09, -0.1, -0.22]),
    cut([-0.25, 14.2, -2.4], [2.6, 2.6, 0.9], 'el.water.surface', [0.17, -0.03, Math.PI / 4]),
  ]),
  sulk: glaze(sulk.model, 'el.water.foam', [
    ['mat.darkbrick.base', 'el.water.body'], ['mat.darkbrick.hi', 'cold.rim'],
    ['mat.slate.hi', 'el.water.surface'], ['mat.loam.base', 'ore.verdigris.dark'],
  ], [
    cut([-6.2, 3.72, 8.67], [3.3, 1.15, 1.65], 'el.water.foam', [-0.08, 0.1, -0.25]),
    cut([6.2, 3.72, 8.67], [3.3, 1.15, 1.65], 'el.water.foam', [-0.08, -0.1, 0.25]),
    cut([-3, 9.55, -4.35], [3.1, 2.5, 2.8], 'cold.body', [0.2, -0.3, 0.27]),
  ]),
};

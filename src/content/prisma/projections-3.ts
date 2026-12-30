import { TX, type EnemyDef, type ModelPart } from '../../enemies/types';
import burnout from '../enemies/burnout';
import cynicism from '../enemies/cynicism';
import dread from '../enemies/dread';
import hallOfMirrors from '../enemies/hall-of-mirrors';
import isolation from '../enemies/isolation';
import notYet from '../enemies/not-yet';
import numbness from '../enemies/numbness';
import paralysis from '../enemies/paralysis';
import pretence from '../enemies/pretence';
import shortcut from '../enemies/shortcut';
import spark from '../enemies/spark';
import tribunal from '../enemies/tribunal';
import whatIf from '../enemies/what-if';
import { pal, type PalToken } from '../palette';

type Triple = ModelPart['pos'];
type Ramp = ReadonlyArray<readonly [from: PalToken, to: PalToken]>;

function cut(pos: Triple, size: Triple, token: PalToken, rot?: Triple, joint?: string): ModelPart {
  return {
    pos: [pos[0] * TX, pos[1] * TX, pos[2] * TX],
    size: [size[0] * TX, size[1] * TX, size[2] * TX],
    color: pal(token),
    rot: [0.035 + (rot?.[0] ?? 0), 0.045 + (rot?.[1] ?? 0), 0.055 + (rot?.[2] ?? 0)],
    ...(joint && { joint }),
  };
}

function finish(def: EnemyDef, tint: PalToken, ramp: Ramp, facets: ModelPart[]) {
  const tones = new Map(ramp.map(([from, to]) => [pal(from), pal(to)]));
  const model = def.model.map(part => ({
    ...part,
    color: part.glow || part.inlay || part.eye ? part.color : (tones.get(part.color) ?? part.color),
  }));
  return { model: [...model, ...facets], tint: pal(tint) };
}

export const prismaProjections3: Record<string, { model: ModelPart[]; tint: number }> = {
  dread: finish(dread, 'cold.body', [
    ['mood.held', 'el.water.fog'], ['cloth.hi', 'el.water.body'], ['bone.dim', 'cold.rim'], ['iron.hi', 'el.water.surface'],
  ], [
    cut([3,18,-8.5],[1,8,2],'cold.dim', [0.1,0,0]),
    cut([3,22.5,-8.5],[1,3,1],'el.water.surface', [0.35,0,0]),
    cut([3,24.5,-2],[1,2,1],'el.water.foam', [0.35,0,0.2]),
    cut([0,2,6.6],[9,1,1],'cold.rim'),
  ]),
  'not-yet': finish(notYet, 'el.water.foam', [
    ['limestone.hi', 'cold.rim'], ['mat.ashlar.hi', 'cold.dim'], ['brass.hi', 'el.water.foam'], ['mat.bough.hi', 'el.water.body'],
  ], [
    cut([-8.5,18.75,0],[4,1,9],'el.water.surface'),
    cut([-8.5,19,3],[2,1,3],'el.water.foam', [0,0.12,0]),
    cut([8,13.75,9.5],[2,2,2],'el.water.surface', [0,0,0.5]),
    cut([-5,23.75,-4.75],[3,3,1],'cold.body', [-0.08,0,0.27]),
  ]),
  paralysis: finish(paralysis, 'cold.body', [
    ['husk.doubt.hi', 'husk.distraction.dark'], ['husk.doubt.base', 'el.water.fog'], ['limestone.hi', 'cold.rim'], ['limestone.base', 'el.water.surface'],
  ], [
    cut([-3.8,12.5,3.8],[1,9,1],'husk.distraction.base', [0,0,0.15]),
    cut([3.8,13.25,3.9],[1,7,1],'cold.rim', [0,0,-0.13]),
    cut([0,17,6.1],[2,2,1],'el.water.foam', [0,0,0.72]),
    cut([0,32.5,-4],[9,1,2],'el.water.surface', [0,0,-0.11]),
  ]),
  tribunal: finish(tribunal, 'cold.body', [
    ['mat.slate.dark', 'el.water.fog'], ['paper.dark', 'cold.deep'], ['paper.hi', 'cold.rim'], ['brass.hi', 'el.water.surface'],
  ], [
    cut([-12,15.5,4.25],[5,1,1],'cold.body', [0,0,0.20]),
    cut([0,24.5,4.25],[5,1,1],'el.water.foam'),
    cut([12,19.5,4.25],[5,1,1],'cold.body', [0,0,-0.20]),
    cut([0,3,-4.8],[19,1,1],'el.water.surface'),
    cut([0,3.3,-4.38],[11,1,1],'cold.rim'),
  ]),
  burnout: finish(burnout, 'el.water.foam', [
    ['paper.hi', 'cold.rim'], ['cold.body', 'el.water.surface'], ['husk.doubt.hi', 'el.water.fog'],
  ], [
    { ...cut([-0.5,-1.5,-1.7],[1,6,1],'el.water.surface', [0.08,0,0.04]), parent: 'armL' },
    { ...cut([0.2,0,-1.8],[1,4,1],'cold.body', [-0.08,0,0]), parent: 'armR' },
    cut([1.5,6.7,-3.6],[2,3,1],'cold.body',[0,0,0.25]),
    cut([-3.5,3,3.6],[1,3,1],'el.water.foam',[0.07,0,0.08]),
  ]),
  'hall-of-mirrors': finish(hallOfMirrors, 'el.water.foam', [
    ['mat.starresin.base', 'el.water.fog'], ['mat.starresin.hi', 'el.water.surface'], ['el.water.body', 'el.water.surface'], ['mat.heartwood.hi', 'cold.dim'],
  ], [
    cut([-5.65,14.4,3.3],[1,24,1],'cold.rim'),
    cut([5.65,15.4,3.4],[1,24,1],'cold.body'),
    cut([0,31.75,3.4],[5,2,1],'el.water.foam', [0,0,0.10]),
    cut([-9.7,26.75,1.35],[4,1,1],'cold.body', [0,-0.5,0.16]),
    cut([9.7,20.25,1.35],[4,1,1],'el.water.foam', [0,0.5,-0.16]),
  ]),
  pretence: finish(pretence, 'husk.distraction.hi', [
    ['mat.bamboo.hi', 'cold.dim'], ['mat.shadebough.base', 'husk.distraction.dark'], ['mat.shadebough.hi', 'el.water.body'], ['mat.sunseal.hi', 'cold.rim'], ['el.water.surface', 'husk.distraction.base'],
  ], [
    cut([-4.4,10.5,2],[1,5,2],'husk.distraction.hi', [0,0,0.14]),
    cut([4.25,11,1.7],[1,4,2],'el.water.surface', [0,0,-0.19]),
    cut([4.1,17.1,1.75],[1,2,1],'el.water.foam', [0,0,-0.25]),
    cut([0,5.25,-3.7],[5,1,1],'husk.distraction.base', [0,0,-0.55]),
  ]),
  shortcut: finish(shortcut, 'el.water.foam', [
    ['mat.palestone.base', 'el.water.fog'], ['mat.palestone.hi', 'cold.dim'], ['mat.meteorglass.hi', 'el.water.body'], ['mat.meteorglass.base', 'el.water.surface'],
  ], [
    cut([-3.75,7.5,2.05],[1,5,1],'el.water.surface'),
    cut([3.75,7.75,2.05],[1,4,1],'cold.body'),
    cut([0.5,10.9,3.05],[5,1,1],'el.water.foam', [0,0,0.10]),
    cut([6.5,6.1,4.03],[1,5,1],'cold.body', [0,-0.35,0], 'leaf'),
  ]),
  spark: finish(spark, 'el.water.foam', [
    ['mat.deepstone.hi', 'el.water.body'], ['mat.deepstone.base', 'el.water.fog'], ['copper.hi', 'el.water.surface'],
  ], [
    cut([-2.2,11.1,5],[1,3,1],'cold.body', [-0.2,0,0.17]),
    cut([3,14.3,4.6],[1,2,1],'el.water.surface', [-0.18,0,-0.2]),
    cut([3,13.8,-6.45],[1,4,1],'el.water.surface', [0,0,-0.45], 'static'),
    cut([3.14,16.5,-6.85],[1,2,1],'cold.body', [0,0,-0.45], 'static'),
  ]),
  cynicism: finish(cynicism, 'cold.body', [
    ['bone.faded', 'cold.dim'], ['bone.dim', 'cold.rim'], ['mat.flagstone.base', 'el.water.fog'], ['iron.base', 'el.water.body'], ['captive.ember', 'light.ember'],
  ], [
    cut([-4.65,9.5,-1],[1,6,2],'el.water.surface',[0,0,0.12]),
    cut([4.75,9.5,-0.5],[1,5,2],'cold.body',[0,0,-0.15]),
    cut([-2,19.6,4.75],[4,1,1],'el.water.surface',[0,0,-0.10],'snuffer'),
    cut([8.75,20.2,0.8],[5,1,1],'el.water.foam', [0,0,0.35], 'snuffer'),
  ]),
  isolation: finish(isolation, 'el.water.foam', [
    ['cold.deep', 'el.water.fog'], ['outer.ice.rim', 'el.water.surface'], ['outer.ice.zenith', 'el.water.body'],
  ], [
    cut([-6.1,10.9,-2.8],[2,7,2],'el.water.foam', [0.23,0,0.13]),
    cut([6.1,11.9,-2.5],[2,8,2],'cold.body', [0.23,0,-0.13]),
    cut([-5.3,15.5,6.1],[1,3,1],'cold.body', [0,0,-0.38]),
    cut([5.3,15.5,6.1],[1,3,1],'el.water.foam', [0,0,0.38]),
  ]),
  numbness: finish(numbness, 'cold.body', [
    ['cold.rim', 'el.water.body'], ['cold.body', 'cold.rim'], ['paper.hi', 'el.water.surface'],
  ], [
    cut([-5.25,15.75,4.15],[1,7,1],'el.water.foam', [0,0,0.06]),
    cut([5.25,12.25,4.2],[1,9,1],'cold.body', [0,0,-0.06]),
    cut([-2.15,26,-3],[2,5,1],'el.water.surface', [0.12,0,-0.27]),
    cut([0,23,5.15],[5,1,1],'el.water.foam', [0,0,0.08]),
  ]),
  'what-if': finish(whatIf, 'husk.distraction.hi', [
    ['paper.base', 'cold.dim'], ['paper.dark', 'el.water.fog'], ['paper.hi', 'cold.rim'], ['cold.dim', 'husk.distraction.dark'], ['cold.body', 'husk.distraction.hi'],
  ], [
    cut([-4.25,14,2.8],[1,7,1],'cold.body', [0,0,-0.27]),
    cut([-3.45,7.2,3.3],[1,4,1],'el.water.foam', [0,0,0.35]),
    cut([3.65,8.5,-3.85],[1,4,1],'husk.distraction.base', [0.1,0,0.49]),
    cut([0.7,21,-4.1],[4,1,1],'husk.distraction.hi', [0,0,0.5]),
  ]),
};

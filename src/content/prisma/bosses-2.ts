import { TX, type ModelPart } from '../../enemies/types';
import { pal, type PalToken } from '../palette';
import grudge from '../bosses/grudge';
import oldRule from '../bosses/old-rule';
import verdict from '../bosses/verdict';
import furnace from '../bosses/furnace';
import impostor from '../bosses/impostor';
import manyFaces from '../bosses/many-faces';
import shadow from '../bosses/shadow';
import { box } from '../bosses/resistance-light';

type Texels = ModelPart['size'];
const crystal = (pos: Texels, size: Texels, token: PalToken, rot?: Texels, joint?: string): ModelPart =>
  box(pos, size, pal(token), { rot, joint });

function clad(source: readonly ModelPart[], shades: Partial<Record<PalToken, PalToken>>, extra: ModelPart[]): ModelPart[] {
  const tones = new Map<number, number>();
  for (const [from, to] of Object.entries(shades)) tones.set(pal(from as PalToken), pal(to));
  return [...source.map(p => ({ ...p, color: p.glow || p.inlay ? p.color : tones.get(p.color) ?? p.color })), ...extra];
}

function smile(center: Texels, width: number, rise: number, ink: PalToken, joint?: string, yaw = 0): ModelPart[] {
  const [x, y, z] = center, co = Math.cos(yaw), si = Math.sin(yaw);
  // Step out along each mask's own normal, including the six turning faces.
  const piece = (u: number, v: number, w: number, h: number, roll = 0) => {
    const depth = roll ? .22 : 0;
    return crystal([x + u * co + depth * si, y + v, z - u * si + depth * co],
      [w, h, .55], ink, [0, yaw, roll], joint);
  };
  return [
    piece(0, 0, width * 0.58, 0.68),
    piece(-width * 0.34, rise * 0.45, width * 0.38, 0.68, -Math.atan2(rise, width * 0.38)),
    piece(width * 0.34, rise * 0.45, width * 0.38, 0.68, Math.atan2(rise, width * 0.38)),
  ];
}

const grudgeShell = clad(grudge.model.map(p => p.rot && p.pos[1] === 9.5 * TX && p.pos[2] === 12 * TX
  ? { ...p, pos: [p.pos[0], 10.1 * TX, 11.6 * TX], size: [8 * TX, 2.25 * TX, 3.2 * TX], rot: [0, 0, -Math.sign(p.pos[0]) * .08] }
  : p), {
  'mat.loam.outline': 'mat.meteorglass.outline',
  'mat.loam.dark': 'mat.meteorglass.dark',
  'mat.loam.base': 'mat.meteorglass.base',
  'mat.deepstone.base': 'ore.verdigris.dark',
  'mat.deepstone.hi': 'ore.verdigris.base',
}, [
  crystal([-10.5, 14.5, -2.25], [2.4, 5, 4], 'ore.verdigris.hi', [0.12, 0.14, 0.55]),
  crystal([-5.25, 16, -2.5], [2.75, 4.5, 4.25], 'ore.verdigris.hi', [0.11, -0.07, 0.30]),
  crystal([-1.25, 14.5, -5.75], [2.5, 4, 3.75], 'ore.verdigris.base', [0.32, -0.4, 0.45]),
  crystal([4.75, 13.25, -5.5], [3, 5.25, 3.25], 'ore.verdigris.hi', [0.16, 0.12, -0.31]),
  crystal([12.75, 10.1, 2.7], [3.4, 4.2, 3.5], 'ore.verdigris.base', [-0.28, 0.10, -0.35]),
  crystal([-13.25, 8.25, 3.5], [2.9, 5.1, 3.6], 'ore.verdigris.base', [-0.26, 0.03, 0.40]),
  crystal([8.38, 21.71, -2.12], [1.03, 3.1, 0.72], 'ore.verdigris.hi', [0, 0, -0.35], 'sword'),
  ...smile([0, 3.64, 13.94], 7.3, 0.92, 'ink.void'),
]);

const oldRuleTablet = clad(oldRule.model.filter(p => !(p.inlay && p.pos[1] === 23.5 * TX)), {
  'mat.slate.dark': 'mat.obsidian.hi',
  'mat.slate.base': 'mat.slate.hi',
  'mat.slate.hi': 'cold.rim',
  'mat.crate.hi': 'mat.slate.base',
}, [
  crystal([-4.4, 42.5, 1.55], [2.6, 5, 4.75], 'cold.body', [0, 0.07, 0.32]),
  crystal([1.2, 44.25, -0.9], [2.1, 4.75, 4.5], 'cold.rim', [-0.16, -0.08, -0.32]),
  crystal([-9.7, 12, 2.5], [2.4, 9.5, 3.5], 'mat.slate.base', [0, 0, -0.04]),
  crystal([10.41, 36.3, 5.49], [1.6, 5.6, 2.1], 'cold.rim', [0, 0, 0.06], 'ruler'),
  crystal([11.72, 18.5, 6.16], [0.8, 24.5, 0.65], 'cold.body', [0, 0, 0.06], 'ruler'),
  ...smile([0, 23.3, 3.64], 6.2, 1.3, 'ink.void'),
]);

const verdictBench = clad(verdict.model, {
  'mat.stone.outline': 'mat.deepstone.dark',
  'mat.stone.dark': 'el.water.body',
  'paper.dark': 'cold.rim',
  'paper.hi': 'cold.body',
  'mat.crate.dark': 'el.water.body',
  'mat.crate.base': 'el.water.fog',
}, [
  crystal([-13, 17.45, 6.8], [5.25, 1.2, 1.8], 'el.water.surface'),
  crystal([13, 17.45, 6.8], [5.25, 1.2, 1.8], 'el.water.surface'),
  crystal([0, 2.8, 7.25], [11.4, 1, 1.6], 'el.water.surface'),
  crystal([-2.8, 32, -3.2], [2.6, 5.5, 3.3], 'cold.rim', [0.10, 0, 0.25]),
  crystal([1.6, 33.25, -4.7], [2.6, 5.5, 3.3], 'cold.body', [-0.13, 0, -0.24]),
  crystal([15.3, 31.3, 7.85], [4.1, 2.7, 0.8], 'el.water.surface', [0, 0, -0.35], 'gavel'),
  crystal([-8, 13.5, 8.47], [0.65, 8.6, 0.6], 'cold.rim', [0, 0, 0.07], 'sheet'),
  ...smile([0, 21.35, 4.15], 5.1, 0.86, 'cold.rim'),
]);

const furnaceKiln = clad(furnace.model, {
  'copper.dark': 'mat.solarglass.outline',
  'copper.base': 'mat.solarglass.base',
  'copper.hi': 'mat.solarglass.hi',
  'el.ember.dead': 'mat.solarglass.dark',
}, [
  crystal([-10.75, 16.4, 0.5], [1.5, 13.4, 5], 'mat.solarglass.dark', [0.16, 0.02, -0.07]),
  crystal([10.75, 16.4, -0.5], [1.5, 13.4, 5], 'mat.solarglass.dark', [-0.12, -0.02, 0.07]),
  crystal([-10.8, 22.8, 5], [2.25, 7.5, 4.1], 'mat.solarglass.hi', [-0.25, -0.1, -0.31]),
  crystal([10.8, 23, 4.8], [2.25, 8.15, 4.1], 'mat.solarglass.hi', [-0.24, 0.1, 0.31]),
  crystal([7.7, 42.3, -2.65], [6.8, 1.35, 6.75], 'mat.solarglass.hi', [0, 0, -0.25], 'flue'),
  crystal([-10.78, 9.5, 14.87], [1.45, 9.7, 5.5], 'mat.solarglass.dark', [0, -0.45, 0], 'door'),
  ...smile([0, 17.62, 9.16], 5.7, 1.0, 'mat.solarglass.outline'),
]);

const impostorMirror = clad(impostor.model.filter(p => p.joint !== 'smile'), {
  'brass.dark': 'mat.solarglass.outline',
  'brass.base': 'mat.solarglass.dark',
  'brass.hi': 'mat.solarglass.base',
  'paper.base': 'cold.rim',
}, [
  crystal([-10.2, 26.65, 1.7], [3.3, 9.2, 2.75], 'mat.solarglass.hi', [-0.11, -0.12, 0.1]),
  crystal([10.2, 26.65, 1.7], [3.3, 9.2, 2.75], 'mat.solarglass.hi', [-0.11, 0.12, -0.1]),
  crystal([-4.9, 36.5, 1.6], [3.1, 4.5, 3.6], 'mat.solarglass.hi', [0, 0.06, 0.35]),
  crystal([3.5, 38.25, 0.9], [3, 4.5, 3.6], 'cold.rim', [0, 0.06, -0.51]),
  crystal([0, 12.35, 3.45], [9.5, 2.35, 1.5], 'cold.body', [0, 0, 0], 'smile'),
  crystal([-6.35, 14.15, 3.58], [6.6, 2.35, 1.5], 'cold.body', [0, 0, -0.64], 'smile'),
  crystal([6.35, 14.15, 3.58], [6.6, 2.35, 1.5], 'cold.body', [0, 0, 0.64], 'smile'),
  crystal([-9.7, 17.15, 3.42], [3.7, 1.82, 1.48], 'cold.rim', [0, 0, -0.94], 'smile'),
  crystal([9.7, 17.15, 3.42], [3.7, 1.82, 1.48], 'cold.rim', [0, 0, 0.94], 'smile'),
  crystal([0, 12.77, 4.3], [8, 0.8, 0.5], 'paper.hi', [0, 0, 0], 'smile'),
  crystal([-6.3, 14.5, 4.39], [4.8, 0.8, 0.52], 'paper.hi', [0, 0, -0.64], 'smile'),
  crystal([6.3, 14.5, 4.39], [4.8, 0.8, 0.52], 'paper.hi', [0, 0, 0.64], 'smile'),
  crystal([-6.6, 19.8, 2.51], [1.65, 1.15, 0.67], 'mat.solarglass.hi'),
  crystal([6.6, 19.8, 2.51], [1.65, 1.15, 0.67], 'mat.solarglass.hi'),
]);

const masks = [
  [-12.5, 11, 0, -Math.PI / 2], [12.5, 9.5, 0, Math.PI / 2], [0, 9, 12.5, 0],
  [0, 10.5, -12.5, Math.PI], [9.25, 7.5, 9.25, Math.PI / 4], [-9.25, 7.5, -9.25, -3 * Math.PI / 4],
] as const;
const manyFacesCarousel = clad(manyFaces.model, {
  'mat.obsidian.base': 'mat.obsidian.hi',
  'mat.obsidian.hi': 'mat.obsidian.accent',
  'paper.base': 'cold.body',
}, [
  crystal([-5.52, 30.2, -4.75], [2.95, 4.55, 3.5], 'husk.distraction.hi', [0.12, 0.14, 0.35]),
  crystal([4.3, 31, -5.3], [2.6, 5.45, 3.45], 'mat.obsidian.accent', [-0.16, -0.06, -0.42]),
  crystal([-5.4, 24.95, 7.6], [2.25, 0.68, 0.74], 'husk.distraction.hi', [0, 0, 0.09]),
  crystal([5.4, 24.95, 7.6], [2.25, 0.68, 0.74], 'husk.distraction.hi', [0, 0, -0.09]),
  ...smile([0, 18.02, 7.64], 5.4, 0.92, 'ink.void'),
  ...masks.flatMap(([x, y, z, turn]) =>
    smile([x + Math.sin(turn) * 0.78, y - 2.55, z + Math.cos(turn) * 0.78], 4.2, 0.65, 'ink.void', 'dance', turn)),
]);

const shadowHood = clad(shadow.model.map(p => p.name === 'tell' ? { ...p, eye: false } : p), {
  'cold.deep': 'mat.obsidian.hi',
  'cold.rim': 'cold.dim',
  'cold.dim': 'mat.obsidian.accent',
}, [
  crystal([-3.8, 28.1, 0.45], [1.45, 4.35, 4.25], 'cold.rim', [0.1, 0.23, -0.33], 'hood'),
  crystal([3.8, 28.1, 0.45], [1.45, 4.35, 4.25], 'cold.rim', [0.1, -0.23, 0.33], 'hood'),
  crystal([0, 29.7, -0.7], [3.15, 1.25, 3.45], 'mat.obsidian.accent', [0.15, 0, 0], 'hood'),
  crystal([-3.3, 16.8, 2.77], [2.1, 4.4, 1.05], 'mat.obsidian.accent', [0, 0, -0.33]),
  crystal([3.3, 16.8, 2.77], [2.1, 4.4, 1.05], 'mat.obsidian.accent', [0, 0, 0.33]),
  box([-1.65, 25.2, 4.06], [1.75, 1.6, 0.42], pal('cold.body'), { glow: true, eye: true, joint: 'hood' }),
  box([1.65, 25.2, 4.06], [1.75, 1.6, 0.42], pal('cold.body'), { glow: true, eye: true, joint: 'hood' }),
  ...smile([0, 22.98, 4.05], 2.6, 0.63, 'cold.rim', 'hood'),
]);

export const prismaBosses2: Record<string, { model: ModelPart[]; tint: number }> = {
  grudge: { model: grudgeShell, tint: pal('ore.verdigris.hi') },
  'old-rule': { model: oldRuleTablet, tint: pal('cold.body') },
  verdict: { model: verdictBench, tint: pal('el.water.foam') },
  furnace: { model: furnaceKiln, tint: pal('mat.solarglass.hi') },
  impostor: { model: impostorMirror, tint: pal('cold.rim') },
  'many-faces': { model: manyFacesCarousel, tint: pal('husk.distraction.hi') },
  shadow: { model: shadowHood, tint: pal('cold.body') },
};

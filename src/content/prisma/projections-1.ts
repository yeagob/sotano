import { TX, type ModelPart } from '../../enemies/types';
import alarm from '../enemies/alarm';
import autopilot from '../enemies/autopilot';
import avoidance from '../enemies/avoidance';
import comparison from '../enemies/comparison';
import craving from '../enemies/craving';
import critic from '../enemies/critic';
import distraction from '../enemies/distraction';
import doubt from '../enemies/doubt';
import gloom from '../enemies/gloom';
import impulse from '../enemies/impulse';
import panic from '../enemies/panic';
import procrastination, { procrastinationB, procrastinationC } from '../enemies/procrastination';
import { pal, type PalToken } from '../palette';

type Triple = ModelPart['size'];
type Swap = readonly [from: PalToken, to: PalToken];

const tx = (v: Triple): Triple => [v[0] * TX, v[1] * TX, v[2] * TX];
const box = (pos: Triple, size: Triple, color: PalToken, placement: Partial<ModelPart> = {}): ModelPart =>
  ({ pos: tx(pos), size: tx(size), color: pal(color), ...placement });

const coat = (
  model: ModelPart[], tint: PalToken, colors: readonly Swap[], additions: ModelPart[],
  adjust: (part: ModelPart) => ModelPart = part => part,
) => {
  const tones = new Map(colors.map(([from, to]) => [pal(from), pal(to)]));
  return {
    tint: pal(tint),
    model: [
      ...model.map(p => adjust({
        ...p, pos: [...p.pos], size: [...p.size],
        ...(p.rot ? { rot: [...p.rot] } : {}),
        color: p.glow || p.inlay ? p.color : tones.get(p.color) ?? p.color,
      })),
      ...additions,
    ],
  };
};

const violet = 'husk.distraction.hi';
const mist = 'cold.body';
const frost = 'el.water.foam';
const glass = 'el.water.surface';
const ocean = 'el.water.body';

function distractionPrisma() {
  const dark = 'husk.distraction.dark';
  const mid = 'husk.distraction.base';
  const shape: ModelPart[] = [
    box([0, 2.52, -.30], [6.02, 4.28, 4.7], dark, { name: 'body' }),
    box([0, 2.52, 2.20], [6.42, 4.7, 1.12], 'ink.void', { inlay: true }),
    ...distraction.model.filter(p => p.name === 'tell').map((p, i) => ({
      ...p, pos: tx(i ? [1.47, 3.05, 2.85] : [-1.51, 2.76, 2.85]), size: tx([2, 2, .48]),
    })),
    box([0, 4.72, -.35], [5.60, .78, 4.08], mid),
    box([.60, 5.27, -.78], [3.75, .48, 3.35], dark, { rot: [.02, -.08, .06] }),
    box([.30, .42, -.50], [4.67, .62, 3.30], mid),
    box([-2.99, 3.14, -.58], [1.04, 3.84, 3.22], mid, { rot: [-.09, .02, .15] }),
    box([3.02, 2.27, -.57], [1.10, 3.42, 3.58], mid, { rot: [.08, -.10, .06] }),
    box([-2.87, 4.82, -1.49], [1.01, .50, 1.58], violet, { rot: [-.16, .06, .2] }),
    box([2.62, 1.34, -2.16], [1.63, .65, 1.02], violet, { rot: [-.05, .14, -.11] }),
    box([.28, 2.42, -2.92], [3.60, 2.48, 1.24], mid, { rot: [.08, -.06, .16] }),
    box([.66, 2.41, -3.48], [1.71, 1.55, .56], dark, { rot: [.07, -.04, .34] }),
    box([.05, 1.22, 2.79], [.87, .22, .23], mid, { rot: [.08, 0, 0] }),
    box([-.49, 1.35, 2.85], [.41, .21, .34], violet, { rot: [0, .09, -.49] }),
    box([.59, 1.35, 2.85], [.41, .21, .34], violet, { rot: [0, -.09, .49] }),
  ];
  const wake = (pos: Triple, size: Triple, color: PalToken, rot: Triple) =>
    shape.push(box(pos, size, color, { joint: 'shards', rot }));
  wake([-3.77, 3.75, -1.78], [2.65, 2.50, 3.14], dark, [.12, .15, .41]);
  wake([-4.50, 4.56, -2.61], [2.77, 1.88, 2.95], mid, [.26, .20, .43]);
  wake([-4.88, 5.26, -2.12], [1.99, .48, 1.97], violet, [.14, .28, .44]);
  wake([-5.96, 5.27, -3.70], [1.77, 1.68, 2.05], dark, [.49, .18, .74]);
  wake([-6.39, 5.66, -3.83], [1.39, .63, 1.78], mid, [.37, .15, .63]);
  wake([-7.26, 6.12, -4.78], [1.07, 1.07, 1.20], violet, [.50, -.19, .55]);
  wake([-5.34, 2.89, -3.92], [1.03, 1.15, 1.45], mid, [.28, -.20, .85]);
  wake([-6.87, 3.92, -5.43], [.64, .53, .73], violet, [.11, .36, .71]);
  wake([3.73, 1.61, -1.51], [2.36, 2.08, 2.71], dark, [.25, .18, .40]);
  wake([4.50, 1.12, -2.37], [1.97, 1.38, 1.83], mid, [.33, -.14, .50]);
  wake([4.94, .76, -2.19], [1.34, .66, 1.12], violet, [.15, .22, .46]);
  wake([5.96, .28, -3.12], [1.11, 1.01, 1.31], dark, [.47, .15, .62]);
  wake([6.73, -.03, -4.10], [.72, .68, .82], mid, [.21, .39, .45]);
  wake([4.69, .13, -4.31], [.59, .48, .67], violet, [.26, -.04, .59]);
  return { tint: pal(violet), model: shape };
}

const wakingKey = coat(autopilot.model, 'copper.hi', [
  ['iron.dark', 'cold.deep'], ['iron.base', 'cold.dim'], ['copper.base', 'copper.dark'],
], [
  box([-4.04, 17.31, 1.55], [.91, .61, 3.2], glass, { rot: [.08, 0, .2] }),
  box([4.04, 17.31, 1.55], [.91, .61, 3.2], glass, { rot: [.08, 0, -.2] }),
  box([.5, 9.5, 5.54], [1.13, 1.13, .33], frost, { rot: [0, 0, Math.PI / 4] }),
  box([-4, 13.5, -7.91], [1.38, 1.83, .4], 'copper.hi', { joint: 'key', rot: [0, 0, -.46] }),
  box([4, 9.5, -7.91], [1.38, 1.83, .4], 'copper.hi', { joint: 'key', rot: [0, 0, -.46] }),
]);

const refuge = coat(avoidance.model, frost, [
  ['path.emotion.dark', ocean], ['path.emotion.shadow', 'el.water.fog'], ['mat.ashlar.hi', glass],
], [
  box([-4.71, 9.51, -4.91], [3.42, .65, 1.62], frost, { joint: 'lid', rot: [-.1, .32, -.14] }),
  box([-.85, 10.77, -3.95], [3.72, .55, 1.36], mist, { joint: 'lid', rot: [-.1, .32, -.14] }),
  box([2.76, 10.24, -2.64], [3.37, .51, 1.20], glass, { joint: 'lid', rot: [-.1, .32, -.14] }),
  box([.45, 1.80, 4.52], [4.2, .54, .54], glass, { rot: [0, 0, .087] }),
  box([-2.17, 1.80, 4.88], [1.41, .32, .47], frost, { rot: [0, .10, -.18] }),
]);

const filledCup = coat(craving.model, 'living.glow', [
  ['path.body.shadow', 'living.dark'], ['path.body.dark', 'living.base'], ['mat.youngleaf.hi', 'living.hi'],
], [
  box([-5.75, 18.89, 1.27], [2.11, .55, 5.04], 'living.glow', { rot: [0, -.15, .10] }),
  box([6.15, 16.9, -.39], [1.88, .53, 5.41], 'living.glow', { rot: [0, .12, -.155] }),
  box([-.91, 17.99, -3.17], [5.15, .93, 1.65], 'living.hi', { rot: [0, .19, .09] }),
  box([.25, 7.05, 4.82], [4.76, .46, .42], 'living.glow', { joint: 'jaw', rot: [0, 0, -.025] }),
  box([.31, .29, 4.30], [2.07, 1.30, .57], frost, { parent: 'armL', rot: [.04, -.12, .19] }),
]);

const kindQuill = coat(critic.model, mist, [
  ['paper.dark', 'cold.dim'], ['paper.base', 'cold.body'], ['cold.deep', 'el.water.fog'],
], [
  box([-2.2, 20.62, 3.96], [5.2, .42, .59], frost, { rot: [0, -.06, .02] }),
  box([2.45, 18.58, 3.86], [3.90, .43, .63], glass, { rot: [0, .13, -.025] }),
  box([-1.9, 16.64, -3.55], [4.77, .39, .63], mist, { rot: [0, -.1, .035] }),
  box([8.27, 23.65, 6.03], [.92, 3.41, .51], frost, { joint: 'quill', rot: [0, 0, -.61] }),
], p => p.pos[1] === 28.5 * TX && p.rot
  ? { ...p, size: tx([4.5, 1, 1.5]), pos: [p.pos[0], 28.51 * TX, p.pos[2]], rot: [0, 0, .045 * Math.sign(p.pos[0])] } : p);

const openQuestion = coat(doubt.model, mist, [
  ['husk.doubt.dark', 'cold.deep'], ['husk.doubt.hi', 'path.mind.shadow'], ['cold.rim', 'path.emotion.base'],
], [
  box([.21, 23.75, 1.36], [7.73, .55, 2.96], mist, { joint: 'hook', rot: [0, .105, .02] }),
  box([7.08, 19.35, 2.15], [.77, 4.43, 2.63], glass, { joint: 'hook', rot: [0, .06, .07] }),
  box([4.88, 12.51, 4.54], [3.75, .43, .44], frost, { joint: 'hook', rot: [0, 0, .043] }),
  box([1.13, 10.5, 5.1], [1.21, 1.21, .62], frost, { rot: [0, 0, Math.PI / 4] }),
  box([.66, 6.63, 7.11], [1.91, .51, .38], mist, { rot: [0, 0, -.1] }),
]);

const spring = coat(impulse.model, frost, [
  ['mat.wetbrick.dark', ocean], ['mat.wetbrick.base', 'cold.dim'], ['mat.wetbrick.hi', glass],
], [
  box([-3.65, 8.67, -2.99], [1.19, .47, 4.79], frost, { rot: [.44, .21, -.055] }),
  box([3.75, 8.68, -2.94], [1.1, .45, 4.68], mist, { rot: [.45, -.22, .05] }),
  box([.43, 4.5, 3.25], [2.82, .35, .50], glass, { joint: 'coil', rot: [0, .04, 0] }),
  box([1.42, 16.6, -1.34], [.89, 2.58, .69], frost, { joint: 'bolt', rot: [-.48, 0, .45] }),
]);

const lantern = coat(panic.model, 'copper.hi', [
  ['husk.panic.base', 'mood.held'], ['husk.panic.hi', 'cold.dim'], ['captive.ember', 'copper.base'],
], [
  box([-5, 13.28, 2.43], [2.97, .44, 3.52], mist, { rot: [.02, -.12, -.05] }),
  box([5.31, 14.28, 2.4], [3.16, .43, 3.33], mist, { joint: 'half', rot: [.02, .12, .058] }),
  box([7.98, 8.51, .25], [.5, 4.35, 1.6], glass, { joint: 'half', rot: [0, 0, .11] }),
  box([-6.5, 8.62, 2.02], [.72, 4.58, .44], frost, { rot: [0, 0, -.13] }),
  box([-2.27, 15.26, .10], [.62, 2.49, .70], 'copper.hi', { rot: [0, -.09, .35] }),
]);

const sortedStack = coat(procrastination.model, 'copper.hi', [
  ['husk.doubt.hi', 'path.mind.shadow'], ['mat.darkbrick.dark', 'cold.deep'],
  ['mat.darkbrick.hi', 'cold.dim'], ['brass.hi', 'copper.hi'],
], [
  box([-1.58, 10.91, 3.16], [6.86, .51, .65], 'path.mind.base', { joint: 'pile', rot: [0, 0, .07] }),
  box([.95, 15.08, 4.01], [6.16, .48, .68], mist, { joint: 'pile', rot: [0, 0, -.1] }),
  box([2.53, 15.65, 4.30], [.94, 1.61, .68], 'copper.hi', { joint: 'pile', rot: [0, .075, -.1] }),
], p => p.joint === 'eyelid'
  ? { ...p, pos: [p.pos[0], p.pos[1] + .58 * TX, p.pos[2]], size: [p.size[0], 1.3 * TX, p.size[2]] } : p);

const openParcel = coat(procrastinationB.model, 'path.mind.glow', [
  ['mat.darkbrick.hi', 'path.mind.shadow'], ['mat.darkbrick.dark', 'cold.deep'], ['brass.hi', 'copper.hi'],
], [
  box([3, 5, 3.83], [.52, 2.88, .48], mist),
  box([-.66, 10.38, 3.30], [6.75, .43, .49], violet, { joint: 'pile', rot: [.085, 0, .14] }),
  box([1.95, 8.28, 2.25], [1.24, 1.24, .69], 'copper.hi', { joint: 'pile', rot: [0, 0, -.57] }),
], p => p.pos[1] === 5 * TX && p.rot
  ? { ...p, pos: tx([-1, 5.38, 3.5]), size: tx([7, 1.18, 1.5]) } : p);

const openSeal = coat(procrastinationC.model, 'copper.hi', [
  ['brass.base', 'copper.dark'], ['brass.hi', 'copper.base'], ['paper.base', 'cold.rim'],
], [
  box([-2.32, 4.48, -2.96], [1.41, 2.81, .62], 'copper.hi', { rot: [0, 0, .22] }),
  box([.67, 9.31, -4.40], [4.77, .37, .63], mist, { joint: 'pile', rot: [.72, 0, 0] }),
  box([1.48, 8.52, .77], [.88, .99, .39], frost, { joint: 'pile', rot: [0, 0, .56] }),
]);

const bell = coat(alarm.model, 'copper.hi', [
  ['brass.base', 'copper.base'], ['brass.hi', 'copper.hi'], ['cold.deep', 'el.water.fog'],
], [
  box([0, 4.44, 5.61], [5.65, .61, .55], glass, { rot: [0, 0, .025] }),
  box([.31, 14.94, 1.34], [5.91, .42, .45], mist, { rot: [0, 0, -.06] }),
  box([8.75, 14.21, 1.99], [3.5, 1.35, .65], frost, { rot: [0, -.06, -.35] }),
  box([-8.83, 9.68, .84], [.97, 3.82, 2.87], glass, { rot: [0, 0, -.30] }),
]);

const honestMirror = coat(comparison.model, frost, [
  ['mat.obsidian.hi', ocean], ['mat.obsidian.accent', 'cold.dim'], ['brass.hi', 'copper.hi'],
  ['paper.base', 'cold.body'],
], [
  box([-6.10, 22.35, -2.16], [.73, 16.93, .61], glass, { rot: [0, 0, .025] }),
  box([7.14, 14.38, -2.13], [.65, 14.19, .60], frost, { rot: [0, 0, -.023] }),
  box([.52, 32.77, -1.64], [10.47, .63, .52], mist, { rot: [0, 0, .012] }),
  box([.31, 31.83, -1.29], [2.11, 2.11, .54], frost, { rot: [0, 0, Math.PI / 4] }),
], p => p.pos[1] > 24 * TX && p.pos[1] < 25 * TX && p.color === pal('cold.rim')
  ? { ...p, name: 'eye', eye: true } : p);

const rainClears = coat(gloom.model, frost, [
  ['mat.stone.base', 'cold.dim'], ['mat.stone.hi', 'cold.rim'], ['brass.hi', 'copper.hi'],
], [
  box([-3.52, 10.95, -.50], [5.56, .57, 4.68], mist, { rot: [.06, -.12, .056] }),
  box([3.69, 10.23, .63], [3.99, .64, 3.48], frost, { rot: [-.07, .16, -.044] }),
  box([9.16, 7.88, .5], [2.7, .52, 2.98], glass, { rot: [.035, .12, .11] }),
  box([2.09, -.91, 1.16], [1.17, 1.13, .55], mist, { rot: [0, 0, Math.PI / 4] }),
], p => p.pos[1] === 7.5 * TX && p.rot
  ? { ...p, size: tx([4.5, 1, 2]), pos: [p.pos[0], 7.7 * TX, p.pos[2]], rot: [0, 0, 0] } : p);

export const prismaProjections1: Record<string, { model: ModelPart[]; tint: number }> = {
  distraction: distractionPrisma(),
  autopilot: wakingKey,
  avoidance: refuge,
  craving: filledCup,
  critic: kindQuill,
  doubt: openQuestion,
  impulse: spring,
  panic: lantern,
  procrastination: sortedStack,
  'procrastination-b': openParcel,
  'procrastination-c': openSeal,
  alarm: bell,
  comparison: honestMirror,
  gloom: rainClears,
};

import type { PalToken } from './palette';

export type Piece = readonly [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tone: PalToken];
export interface Chamber { readonly walls: readonly string[]; readonly floors: readonly string[]; readonly nooks: readonly string[]; readonly hung: readonly string[] }
export interface HallStyle {
  readonly on: readonly string[];
  readonly slots: readonly number[];
  readonly share: number;
  readonly courses: readonly Piece[];
  readonly chambers: readonly Chamber[];
}

const mix = (n: number, s: number) => { const v = Math.sin(n * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const steps = (n: number) => Array.from({ length: n }, (_, i) => i);
const flat = (x0: number, x1: number, y0: number, y1: number, z: number, tone: PalToken): Piece => [x0, x1, y0, y1, 0, z, tone];

const gem = (cy: number, r: number, z: number, tone: PalToken): Piece[] => steps(3).map(i => flat(-r * (i + 1) / 3, r * (i + 1) / 3, cy - r * (3 - i) / 3, cy + r * (3 - i) / 3, z + i * 0.002, tone));

const cloth = (half: number, low: number, high: number, tones: readonly [PalToken, PalToken, PalToken], rod: PalToken, crest: readonly Piece[] = gem((low + high) / 2 + 0.1, half * 0.5, 0.07, tones[2])): Piece[] => [
  [-half - 0.15, half + 0.15, high, high + 0.1, 0, 0.14, rod],
  flat(-half, half, low, high, 0.05, tones[1]),
  flat(-half, -half + 0.12, low, high, 0.06, tones[0]), flat(half - 0.12, half, low, high, 0.06, tones[0]),
  flat(-half + 0.12, half - 0.12, low + 0.2, low + 0.28, 0.06, tones[2]), flat(-half + 0.12, half - 0.12, high - 0.28, high - 0.2, 0.06, tones[2]),
  ...steps(Math.round(half * 4)).map(i => flat(-half + i * 0.5 + 0.06, -half + i * 0.5 + 0.38, low - 0.16, low, 0.05, tones[0])),
  ...crest,
];

const shelf = (half: number, rows: readonly number[], wood: readonly [PalToken, PalToken], goods: readonly PalToken[], kind: 'books' | 'jars', seed: number): Piece[] => rows.flatMap((y, row) => {
  const out: Piece[] = [[-half, half, y, y + 0.09, 0, 0.3, wood[1]], [-half + 0.1, -half + 0.2, y - 0.16, y, 0, 0.2, wood[0]], [half - 0.2, half - 0.1, y - 0.16, y, 0, 0.2, wood[0]]];
  let x = -half + 0.08;
  for (let i = 0; x < half - 0.16; i++) {
    const r = mix(seed + i, row), wide = kind === 'books' ? 0.1 + 0.08 * r : 0.2 + 0.1 * r, tall = kind === 'books' ? 0.34 + 0.2 * mix(i, row + 3) : 0.2 + 0.2 * mix(i, row + 5);
    if (mix(i, seed + row * 7) > 0.18) {
      out.push([x, x + wide, y + 0.09, y + 0.09 + tall, 0.03, kind === 'books' ? 0.22 : 0.05 + wide, goods[Math.floor(mix(i + 9, seed + row) * goods.length)]]);
      if (kind === 'jars') out.push([x + wide * 0.25, x + wide * 0.75, y + 0.09 + tall, y + 0.16 + tall, 0.07, 0.02 + wide * 0.8, wood[0]]);
    }
    x += wide + (kind === 'books' ? 0.02 : 0.1);
  }
  return out;
});

const disc = (cx: number, cy: number, r: number, z: number, tone: PalToken): Piece[] => [
  [cx - r, cx + r, cy - r * 0.42, cy + r * 0.42, 0, z, tone], [cx - r * 0.75, cx + r * 0.75, cy - r * 0.75, cy + r * 0.75, 0, z + 0.003, tone], [cx - r * 0.42, cx + r * 0.42, cy - r, cy + r, 0, z + 0.006, tone],
];
const shield = (cx: number, cy: number, r: number, rim: PalToken, face: PalToken, boss: PalToken): Piece[] => [...disc(cx, cy, r, 0.06, rim), ...disc(cx, cy, r * 0.76, 0.09, face), ...disc(cx, cy, r * 0.28, 0.16, boss)];
const spear = (x: number, low: number, high: number, wood: PalToken, tip: PalToken): Piece[] => [[x - 0.035, x + 0.035, low, high, 0.04, 0.11, wood], [x - 0.08, x + 0.08, high, high + 0.2, 0.05, 0.1, tip], [x - 0.04, x + 0.04, high + 0.2, high + 0.34, 0.05, 0.1, tip]];

const arch = (half: number, low: number, high: number, stone: readonly [PalToken, PalToken], back: PalToken): Piece[] => [
  flat(-half + 0.15, half - 0.15, low, high - 0.2, 0.015, back),
  [-half, -half + 0.2, low, high - 0.25, 0, 0.14, stone[1]], [half - 0.2, half, low, high - 0.25, 0, 0.14, stone[1]],
  [-half - 0.08, -half + 0.28, high - 0.25, high - 0.1, 0, 0.18, stone[0]], [half - 0.28, half + 0.08, high - 0.25, high - 0.1, 0, 0.18, stone[0]],
  [-half + 0.1, half - 0.1, high - 0.1, high + 0.08, 0, 0.14, stone[1]], [-half + 0.35, half - 0.35, high + 0.08, high + 0.24, 0, 0.14, stone[1]],
  [-half - 0.1, half + 0.1, low - 0.14, low, 0, 0.24, stone[0]],
];
const vase = (cx: number, y: number, s: number, tones: readonly [PalToken, PalToken]): Piece[] => [
  [cx - s * 0.3, cx + s * 0.3, y, y + s * 0.15, 0.06, 0.06 + s * 0.35, tones[0]], [cx - s * 0.5, cx + s * 0.5, y + s * 0.15, y + s * 0.75, 0.03, 0.03 + s * 0.45, tones[1]],
  [cx - s * 0.2, cx + s * 0.2, y + s * 0.75, y + s, 0.08, 0.08 + s * 0.25, tones[0]], [cx - s * 0.32, cx + s * 0.32, y + s, y + s * 1.12, 0.05, 0.05 + s * 0.36, tones[1]],
];
const sun = (cy: number, r: number, tones: readonly [PalToken, PalToken]): Piece[] => [
  ...disc(0, cy, r * 0.5, 0.1, tones[1]), ...disc(0, cy, r * 0.28, 0.14, tones[0]),
  ...steps(8).map((i): Piece => { const a = i * Math.PI / 4, x = Math.cos(a) * r * 0.82, y = cy + Math.sin(a) * r * 0.82, s = i % 2 ? 0.07 : 0.1; return [x - s, x + s, y - s, y + s, 0, 0.08, tones[i % 2]]; }),
];

const pipes = (n: number, tones: readonly PalToken[], tall: number): Piece[] => steps(n).flatMap((i): Piece[] => {
  const x = (i - (n - 1) / 2) * 0.32, h = tall * (1 - Math.abs(i - (n - 1) / 2) / n * 1.1);
  return [[x - 0.12, x + 0.12, 0.5, 0.5 + h, 0, 0.18 + 0.05 * (i % 2), tones[i % 2]], [x - 0.07, x + 0.07, 0.5 + h, 0.68 + h, 0.02, 0.13, tones[2]]];
}).concat([[-n * 0.17, n * 0.17, 0.32, 0.5, 0, 0.3, tones[3]]]);

const rug = (hx: number, hz: number, tones: readonly [PalToken, PalToken, PalToken]): Piece[] => [
  [-hx, hx, 0, 0.012, -hz, hz, tones[0]], [-hx + 0.16, hx - 0.16, 0, 0.018, -hz + 0.16, hz - 0.16, tones[1]],
  [-hx + 0.34, hx - 0.34, 0, 0.022, -hz + 0.34, -hz + 0.42, tones[2]], [-hx + 0.34, hx - 0.34, 0, 0.022, hz - 0.42, hz - 0.34, tones[2]],
  ...[[0.55, 0.2], [0.38, 0.38], [0.2, 0.55]].map(([x, z], i): Piece => [-x, x, 0, 0.026 + i * 0.002, -z, z, tones[2]]),
  [-0.2, 0.2, 0, 0.034, -0.2, 0.2, tones[0]],
  ...[-1, 1].flatMap(s => steps(Math.floor(hx * 4)).map((i): Piece => [-hx + i * 0.5 + 0.08, -hx + i * 0.5 + 0.3, 0, 0.01, s > 0 ? hz : -hz - 0.14, s > 0 ? hz + 0.14 : -hz, tones[2]])),
];
const mosaic = (r: number, tones: readonly [PalToken, PalToken, PalToken]): Piece[] => [
  ...steps(16).map((i): Piece => { const a = i * Math.PI / 8, x = Math.cos(a) * r, z = Math.sin(a) * r, s = i % 2 ? 0.17 : 0.22; return [x - s, x + s, 0, 0.014, z - s, z + s, tones[i % 2 ? 1 : 0]]; }),
  ...steps(8).map((i): Piece => { const a = i * Math.PI / 4 + 0.2, x = Math.cos(a) * r * 0.6, z = Math.sin(a) * r * 0.6; return [x - 0.13, x + 0.13, 0, 0.016, z - 0.13, z + 0.13, tones[i % 2 ? 2 : 1]]; }),
  [-0.34, 0.34, 0, 0.018, -0.14, 0.14, tones[0]], [-0.14, 0.14, 0, 0.02, -0.34, 0.34, tones[0]], [-0.14, 0.14, 0, 0.024, -0.14, 0.14, tones[2]],
];
const mat = (hx: number, hz: number, a: PalToken, b: PalToken): Piece[] => [[-hx, hx, 0, 0.012, -hz, hz, a], ...steps(Math.floor(hx * 4)).map((i): Piece => [-hx + 0.06 + i * 0.5, -hx + 0.3 + i * 0.5, 0, 0.018, -hz + 0.08, hz - 0.08, b])];

const pot = (s: number, a: PalToken, b: PalToken): Piece[] => [[-s * 0.3, s * 0.3, 0, s * 0.2, -s * 0.3, s * 0.3, a], [-s * 0.45, s * 0.45, s * 0.2, s * 0.8, -s * 0.45, s * 0.45, b], [-s * 0.22, s * 0.22, s * 0.8, s, -s * 0.22, s * 0.22, a], [-s * 0.32, s * 0.32, s, s * 1.1, -s * 0.32, s * 0.32, b]];
const moved = (p: readonly Piece[], x: number, z: number): Piece[] => p.map(([a, b, c, d, e, f, t]) => [a + x, b + x, c, d, e + z, f + z, t]);
const plant = (tub: readonly [PalToken, PalToken], leaves: readonly PalToken[]): Piece[] => [
  [-0.24, 0.24, 0, 0.3, -0.24, 0.24, tub[0]], [-0.28, 0.28, 0.3, 0.38, -0.28, 0.28, tub[1]],
  ...steps(7).map((i): Piece => { const a = i * 2.4, r = 0.2 - i * 0.02, y = 0.4 + i * 0.09, x = Math.cos(a) * r, z = Math.sin(a) * r; return [x - 0.12, x + 0.12, y, y + 0.14, z - 0.12, z + 0.12, leaves[i % leaves.length]]; }),
];
const candles = (wax: PalToken, dish: PalToken): Piece[] => [[-0.3, 0.3, 0, 0.05, -0.3, 0.3, dish], ...steps(5).map((i): Piece => { const a = i * 2.4, r = i ? 0.17 : 0; return [Math.cos(a) * r - 0.05, Math.cos(a) * r + 0.05, 0.05, 0.6 - i * 0.09, Math.sin(a) * r - 0.05, Math.sin(a) * r + 0.05, wax]; })];
const coil = (a: PalToken, b: PalToken): Piece[] => steps(4).flatMap((i): Piece[] => { const r = 0.34 - (i % 2) * 0.04, y = i * 0.1; return [[-r, r, y, y + 0.09, -r, -r + 0.12, a], [-r, r, y, y + 0.09, r - 0.12, r, a], [-r, -r + 0.12, y, y + 0.09, -r + 0.12, r - 0.12, b], [r - 0.12, r, y, y + 0.09, -r + 0.12, r - 0.12, b]]; });
const boxes = (a: PalToken, b: PalToken): Piece[] => [[-0.36, 0.2, 0, 0.42, -0.3, 0.26, a], [-0.38, 0.22, 0.17, 0.25, -0.32, 0.28, b], [-0.2, 0.2, 0.42, 0.72, -0.22, 0.14, b], [0.12, 0.38, 0, 0.26, 0.1, 0.36, a]];
const spires = (a: PalToken, b: PalToken): Piece[] => steps(5).map((i): Piece => { const q = i * 2.2, r = i ? 0.22 : 0, w = 0.09 - i * 0.008, h = 0.95 - i * 0.15; return [Math.cos(q) * r - w, Math.cos(q) * r + w, 0, h, Math.sin(q) * r - w, Math.sin(q) * r + w, i % 2 ? b : a]; });

const chain = (long: number, iron: PalToken): Piece[] => [[-0.03, 0.03, -long, 0, -0.03, 0.03, iron], ...steps(Math.floor(long * 1.5)).map((i): Piece => [-0.07, 0.07, -0.5 - i * 0.65, -0.35 - i * 0.65, -0.07, 0.07, iron])];
const censer = (long: number, a: PalToken, b: PalToken): Piece[] => [...chain(long, 'iron.dark'), [-0.14, 0.14, -long - 0.12, -long, -0.14, 0.14, b], [-0.3, 0.3, -long - 0.5, -long - 0.12, -0.3, 0.3, a], [-0.34, 0.34, -long - 0.36, -long - 0.28, -0.34, 0.34, b], [-0.16, 0.16, -long - 0.64, -long - 0.5, -0.16, 0.16, b]];
const bundles = (a: PalToken, b: PalToken, long = 0.3): Piece[] => [-0.34, 0, 0.36].flatMap((x, i): Piece[] => { const y = -long - i * 0.12; return [[x - 0.02, x + 0.02, y, 0, -0.02, 0.02, 'mat.fencewood.dark'], [x - 0.13, x + 0.13, y - 0.42, y, -0.13, 0.13, i % 2 ? b : a], [x - 0.08, x + 0.08, y - 0.54, y - 0.42, -0.08, 0.08, i % 2 ? a : b]]; });
const fish = (): Piece[] => [[-0.5, -0.46, -1.45, 0, -0.02, 0.02, 'mat.fencewood.dark'], [0.46, 0.5, -1.45, 0, -0.02, 0.02, 'mat.fencewood.dark'], [-0.6, 0.6, -1.52, -1.45, -0.03, 0.03, 'mat.fencewood.dark'], ...steps(4).flatMap((i): Piece[] => { const x = -0.45 + i * 0.3; return [[x - 0.04, x + 0.04, -2.02, -1.52, -0.08, 0.08, i % 2 ? 'ore.tin.hi' : 'ore.tin.dark'], [x - 0.03, x + 0.03, -2.16, -2.02, -0.12, 0.12, 'ore.tin.dark']]; })];

const oars = (): Piece[] => [-0.3, 0.3].flatMap((x): Piece[] => [[x - 0.04, x + 0.04, 0.3, 2.3, 0.04, 0.12, 'mat.fencewood.hi'], [x - 0.13, x + 0.13, 2.3, 2.95, 0.05, 0.1, x < 0 ? 'mat.wetbrick.hi' : 'mat.dryleaf.hi']]);
const tools = (): Piece[] => [
  [-0.7, 0.7, 2.2, 2.3, 0, 0.1, 'mat.fencewood.dark'],
  [-0.52, -0.45, 1.5, 2.2, 0.04, 0.1, 'mat.fencewood.hi'], [-0.62, -0.35, 1.4, 1.58, 0.03, 0.13, 'iron.base'],
  [-0.12, -0.04, 1.75, 2.2, 0.04, 0.1, 'mat.fencewood.hi'], [-0.2, 0.04, 1.2, 1.75, 0.05, 0.08, 'iron.hi'],
  [0.36, 0.43, 1.55, 2.2, 0.04, 0.1, 'mat.fencewood.hi'], [0.28, 0.51, 1.38, 1.55, 0.04, 0.1, 'iron.base'],
];
const floats = (): Piece[] => [[-0.68, 0.68, 2.5, 2.58, 0, 0.1, 'mat.fencewood.dark'], ...steps(5).map((i): Piece => flat(-0.6 + i * 0.28, -0.57 + i * 0.28, 1.3 + 0.12 * (i % 2), 2.5, 0.04, 'mat.bamboo.base')), ...steps(4).map((i): Piece => flat(-0.6, 0.55, 1.5 + i * 0.28, 1.53 + i * 0.28, 0.045, 'mat.bamboo.base')), ...[[-0.5, 1.35], [0.1, 1.25], [0.5, 1.45]].map(([x, y], i): Piece => [x - 0.11, x + 0.11, y - 0.11, y + 0.11, 0.02, 0.22, i % 2 ? 'mat.palestone.hi' : 'mat.wetbrick.hi'])];
const plates = (): Piece[] => [-0.45, 0.05, 0.5].flatMap((x, i) => shield(x, 1.9 + (i % 2) * 0.55, 0.24, 'mat.palestone.hi', i % 2 ? 'mat.wetbrick.hi' : 'copper.base', 'mat.palestone.base'));
const slate = (): Piece[] => [[-0.62, 0.62, 1.2, 2.7, 0, 0.1, 'mat.slate.dark'], [-0.5, 0.5, 1.32, 2.58, 0, 0.12, 'mat.ashlar.dark'], ...steps(5).map((i): Piece => [-0.36, 0.36 - 0.14 * (i % 3), 2.36 - i * 0.22, 2.42 - i * 0.22, 0, 0.13, 'bone.dim'])];
const prayer = (): Piece[] => [[-0.7, 0.7, 2.86, 2.92, 0, 0.06, 'mat.fencewood.dark'], ...steps(4).map((i): Piece => flat(-0.66 + i * 0.35, -0.38 + i * 0.35, 2.35, 2.86, 0.05, (['mat.slate.hi', 'bone.dim', 'mat.moss.base', 'mat.ashlar.hi'] as const)[i])), ...steps(4).map((i): Piece => flat(-0.58 + i * 0.35, -0.46 + i * 0.35, 2.52, 2.68, 0.06, 'mat.slate.dark'))];

const TEAL = ['mat.wetbrick.base', 'mat.wetbrick.hi', 'bone.paper'] as const, PLUM = ['mat.darkbrick.dark', 'mat.darkbrick.base', 'bone.dim'] as const;
const NIGHT = ['mat.obsidian.dark', 'mat.obsidian.hi', 'el.water.foam'] as const, LAKE = ['el.water.body', 'el.water.surface', 'el.water.foam'] as const;
const DUSK = ['mat.slate.dark', 'mat.slate.base', 'bone.dim'] as const, FOREST = ['mat.leaf.dark', 'mat.leaf.base', 'bone.dim'] as const;
const RUST = ['mat.dryleaf.base', 'mat.dryleaf.hi', 'mat.palestone.hi'] as const, SEA = ['mat.wetbrick.dark', 'mat.wetbrick.hi', 'mat.palestone.hi'] as const;
const PALEWOOD = ['mat.bough.dark', 'mat.bough.hi'] as const, DARKWOOD = ['mat.crate.outline', 'mat.crate.base'] as const, BLUESTONE = ['mat.obsidian.base', 'mat.obsidian.accent'] as const;

export const PIECES = {
  tealcloth: cloth(1.1, 1.3, 3.5, TEAL, 'iron.dark'),
  plumcloth: cloth(0.8, 1.2, 3.4, PLUM, 'iron.dark'),
  scrolls: shelf(1.35, [1.1, 1.85, 2.6], PALEWOOD, ['bone.paper', 'bone.dim', 'mat.wetbrick.hi', 'mat.darkbrick.hi', 'mat.loam.hi'], 'books', 3),
  amphorae: shelf(1.3, [1.2, 2.2], PALEWOOD, ['copper.base', 'copper.hi', 'ore.verdigris.base', 'bone.dim'], 'jars', 7),
  bronzes: [...shield(-0.75, 2.2, 0.5, 'ore.verdigris.dark', 'ore.verdigris.base', 'bone.paper'), ...shield(0.75, 2.2, 0.5, 'ore.verdigris.dark', 'mat.darkbrick.hi', 'bone.paper'), ...spear(0, 0.4, 3, 'mat.bough.dark', 'iron.hi')],
  sunstone: [...arch(1.15, 1.15, 3.3, ['mat.palestone.hi', 'mat.palestone.base'], 'mat.palestone.dark'), ...sun(2.15, 0.72, ['ore.verdigris.base', 'ore.verdigris.hi'])],
  niche: [...arch(0.62, 1.2, 2.7, ['mat.palestone.hi', 'mat.palestone.base'], 'mat.darkbrick.dark'), ...vase(0, 1.2, 0.66, ['ore.verdigris.dark', 'ore.verdigris.base'])],
  tealrug: rug(1.55, 1.2, TEAL), plumrug: rug(1.4, 1.4, PLUM), starfloor: mosaic(1.45, ['ore.verdigris.base', 'mat.palestone.dark', 'mat.darkbrick.hi']),
  urns: [...moved(pot(0.7, 'ore.verdigris.dark', 'ore.verdigris.base'), -0.08, -0.08), ...moved(pot(0.42, 'copper.dark', 'copper.base'), 0.26, 0.24)],
  urn: pot(0.8, 'copper.dark', 'copper.hi'), wicks: candles('bone.dim', 'copper.dark'), sacks: boxes('mat.loam.base', 'mat.loam.hi'),
  censer: censer(6, 'ore.verdigris.base', 'ore.verdigris.dark'),

  icepipes: pipes(7, ['el.water.surface', 'el.water.foam', 'ore.tin.hi', 'mat.obsidian.hi'], 2.4),
  nightcloth: cloth(1, 1.2, 3.5, NIGHT, 'ore.tin.dark'),
  lakecloth: cloth(0.75, 1.1, 3.4, LAKE, 'ore.tin.dark'),
  coldbooks: shelf(1.5, [1.05, 1.8, 2.55], BLUESTONE, ['mat.obsidian.hi', 'ore.tin.hi', 'el.water.surface', 'paper.base', 'mat.slate.base'], 'books', 11),
  mirror: [...arch(0.95, 0.9, 3.4, ['mat.obsidian.hi', 'mat.obsidian.accent'], 'el.water.foam'), flat(-0.5, -0.36, 1.2, 2.7, 0.03, 'mat.cloud.hi'), flat(-0.24, -0.16, 1.5, 2.9, 0.03, 'mat.cloud.hi')],
  frostsun: [...arch(1.1, 1.1, 3.3, ['mat.obsidian.hi', 'mat.obsidian.accent'], 'el.water.body'), ...sun(2.1, 0.7, ['el.water.foam', 'el.water.surface'])],
  nightrug: rug(1.7, 1.4, NIGHT), lakerug: rug(1.5, 1.5, LAKE), frostfloor: mosaic(1.7, ['mat.obsidian.hi', 'el.water.foam', 'mat.obsidian.accent']),
  spires: spires('el.water.surface', 'el.water.foam'), tins: pot(0.75, 'ore.tin.dark', 'ore.tin.hi'), coldwicks: candles('ore.tin.hi', 'mat.obsidian.hi'),

  slatecloth: cloth(0.6, 1.1, 3.3, DUSK, 'mat.fencewood.dark'), greencloth: cloth(0.6, 1.1, 3.3, FOREST, 'mat.fencewood.dark'),
  sutras: shelf(0.72, [1.1, 1.8, 2.5], DARKWOOD, ['bone.dim', 'mat.slate.base', 'mat.ashlar.hi', 'mat.loam.hi', 'mat.moss.base'], 'books', 17),
  herbs: shelf(0.72, [1.2, 2.1], DARKWOOD, ['copper.base', 'mat.moss.hi', 'mat.slate.hi', 'bone.dim'], 'jars', 23),
  tablet: slate(), flags: prayer(),
  stoneniche: [...arch(0.62, 1.1, 2.6, ['mat.ashlar.hi', 'mat.ashlar.dark'], 'mat.slate.dark'), ...vase(0, 1.1, 0.6, ['mat.moss.base', 'mat.moss.hi'])],
  duskrug: rug(1.6, 1.6, DUSK), stonecircle: mosaic(1.8, ['mat.slate.hi', 'mat.moss.base', 'bone.dim']), strawmat: mat(1.2, 0.8, 'mat.loam.base', 'mat.loam.hi'),
  fern: plant(['mat.slate.dark', 'mat.slate.base'], ['mat.leaf.base', 'mat.leaf.hi', 'mat.moss.hi']), jars: [...moved(pot(0.66, 'mat.slate.dark', 'mat.slate.base'), -0.08, -0.05), ...moved(pot(0.4, 'mat.loam.dark', 'mat.loam.hi'), 0.27, 0.25)],
  waxes: candles('bone.dim', 'mat.slate.dark'), drying: bundles('mat.moss.hi', 'mat.slate.hi'),

  oars: oars(), tools: tools(), floats: floats(), plates: plates(),
  seacloth: cloth(0.6, 1.4, 2.9, SEA, 'mat.fencewood.dark'), crocks: shelf(0.66, [1.4, 2.2], DARKWOOD, ['copper.base', 'mat.wetbrick.hi', 'mat.palestone.hi', 'mat.dryleaf.hi'], 'jars', 31), seedjars: shelf(0.66, [1.4, 2.2], DARKWOOD, ['mat.leaf.hi', 'mat.youngleaf.base', 'mat.palestone.base', 'mat.loam.hi'], 'jars', 41),
  searug: rug(1.3, 1.7, SEA), rustrug: rug(1.3, 1.6, RUST), reedmat: mat(1.3, 1, 'mat.bough.base', 'mat.bough.hi'),
  coil: coil('mat.bamboo.base', 'mat.fencewood.hi'), chests: boxes('mat.crate.base', 'mat.crate.hi'), clay: [...moved(pot(0.7, 'copper.dark', 'copper.base'), -0.08, -0.05), ...moved(pot(0.42, 'mat.wetbrick.base', 'mat.wetbrick.hi'), 0.27, 0.25)], seedling: plant(['copper.dark', 'copper.base'], ['mat.youngleaf.base', 'mat.youngleaf.hi', 'mat.leaf.hi']),
  fish: fish(), garlic: bundles('mat.dryleaf.hi', 'mat.palestone.hi', 1.4), leaves: bundles('mat.leaf.hi', 'mat.youngleaf.base', 1.4),
} satisfies Record<string, readonly Piece[]>;

const room = (walls: readonly (keyof typeof PIECES)[], floors: readonly (keyof typeof PIECES)[], nooks: readonly (keyof typeof PIECES)[], hung: readonly (keyof typeof PIECES)[] = []): Chamber => ({ walls, floors, nooks, hung });

export const HALLS: Readonly<Partial<Record<string, HallStyle>>> = {
  desert: {
    on: ['diamond'], slots: [0], share: 0.88,
    courses: [[0, 1, 0, 0.22, 0, 0.09, 'mat.palestone.dark'], [0, 1, 3.72, 3.86, 0, 0.06, 'ore.verdigris.base']],
    chambers: [
      room(['scrolls', 'tealcloth', 'scrolls'], ['tealrug'], ['wicks', 'urns'], ['censer']),
      room(['bronzes', 'plumcloth', 'niche'], ['plumrug'], ['urn', 'sacks']),
      room(['sunstone', 'niche', 'sunstone'], ['starfloor'], ['wicks'], ['censer']),
      room(['amphorae', 'amphorae', 'tealcloth'], [], ['urns', 'urn', 'sacks']),
    ],
  },
  ice: {
    on: ['ice', 'obsidian'], slots: [0], share: 0.78,
    courses: [[0, 1, 0, 0.26, 0, 0.1, 'mat.obsidian.hi'], [0, 1, 3.75, 3.87, 0, 0.06, 'mat.obsidian.accent']],
    chambers: [
      room(['icepipes', 'nightcloth'], ['nightrug'], ['coldwicks', 'spires']),
      room(['coldbooks', 'lakecloth', 'coldbooks'], ['lakerug'], ['tins', 'coldwicks']),
      room(['frostsun', 'mirror'], ['frostfloor'], ['spires']),
      room(['mirror', 'nightcloth', 'icepipes'], [], ['spires', 'tins']),
    ],
  },
  mountain: {
    on: ['ashlar', 'stone'], slots: [-2.5, 2.5], share: 0.72,
    courses: [[0, 1, 0, 0.2, 0, 0.08, 'mat.slate.dark']],
    chambers: [
      room(['sutras', 'slatecloth', 'sutras', 'tablet'], ['duskrug'], ['waxes', 'jars']),
      room(['stoneniche', 'flags', 'greencloth'], ['stonecircle'], ['waxes', 'fern']),
      room(['herbs', 'greencloth', 'stoneniche'], ['strawmat'], ['fern', 'jars'], ['drying']),
      room(['flags', 'tablet', 'slatecloth'], [], ['fern']),
    ],
  },
  port: {
    on: ['log', 'crate', 'raftwood', 'palestone'], slots: [-2.6, 2.6], share: 0.92,
    courses: [[0, 1, 0, 0.18, 0, 0.07, 'mat.crate.dark'], [0, 1, 0.95, 1.05, 0, 0.05, 'mat.fencewood.hi']],
    chambers: [
      room(['floats', 'oars', 'seacloth'], ['searug'], ['coil', 'chests'], ['fish']),
      room(['tools', 'oars', 'tools', 'crocks'], ['reedmat'], ['chests', 'coil']),
      room(['plates', 'crocks'], ['rustrug'], ['clay'], ['garlic']),
      room(['seedjars', 'seacloth', 'seedjars'], ['reedmat'], ['seedling', 'clay'], ['leaves']),
    ],
  },
};

export const HALL_TONES: readonly PalToken[] = [...new Set([...Object.values(PIECES).flat(), ...Object.values(HALLS).flatMap(h => h!.courses)].map(p => p[6]))];

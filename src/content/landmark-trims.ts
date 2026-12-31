import type { PalToken } from './palette';
import { TILE_PX } from './tiles';
import { MATERIALS } from './materials';
import { HALL_TONES } from './hall-pieces';

export type Tones = readonly [PalToken, PalToken, PalToken];
export type ThemeKey = 'trunk' | 'crown' | 'desert' | 'ice' | 'mountain' | 'port';

interface On { readonly on: readonly string[] }
export interface Theme {
  readonly growth: number;
  readonly grows: readonly string[];
  readonly lip?: On & { readonly broken: number };
  readonly quoin?: On;
  readonly haunch?: On;
  readonly stud?: On & { readonly every: number; readonly row: number; readonly tones: Tones };
  readonly cap?: On & { readonly reach: number; readonly tones: Tones };
  readonly pane?: On & { readonly beside: string };
  readonly rib?: On & { readonly share: number };
  readonly knot?: On & { readonly share: number };
  readonly fungus?: On & { readonly share: number; readonly tones: Tones };
  readonly vine?: On & { readonly reach: number; readonly twine?: number; readonly tones: Tones };
  readonly banner?: On & { readonly from: number; readonly every: number; readonly period: number; readonly long: number; readonly tones: Tones };
  readonly net?: On & { readonly every: number };
  readonly rope?: On;
  readonly tuft?: On & { readonly share: number; readonly open: number; readonly tones: Tones; readonly bloom: number };
  readonly litter?: On & { readonly share: number; readonly tones: Tones };
  readonly chips?: On & { readonly share: number; readonly tones: Tones };
  readonly crystal?: On & { readonly share: number; readonly tones: Tones };
  readonly drift?: On & { readonly reach: number; readonly tones: Tones };
  readonly hang?: On & { readonly kind: 'icicle' | 'root' | 'leaf' | 'bunting'; readonly share: number; readonly tones: Tones };
  readonly spray?: On & { readonly share: number; readonly tones: Tones };
}

const BARKS = ['log', 'rootbark', 'oldbark'] as const;
const LEAF: Tones = ['mat.leaf.dark', 'mat.leaf.base', 'mat.leaf.hi'], YOUNG: Tones = ['mat.leaf.base', 'mat.youngleaf.dark', 'mat.youngleaf.base'];
const IVY: Tones = ['mat.cavemoss.hi', 'mat.leaf.dark', 'mat.leaf.base'], GRASS: Tones = ['mat.grass.dark', 'mat.grass.base', 'mat.grass.hi'];
const FALLEN: Tones = ['mat.dryleaf.base', 'mat.dryleaf.hi', 'mat.leaf.base'], ROOT: Tones = ['mat.root.dark', 'mat.rootbark.hi', 'mat.root.base'];
const PALE: Tones = ['limestone.dark', 'limestone.base', 'limestone.hi'], FROST: Tones = ['el.water.body', 'el.water.surface', 'el.water.foam'];
const SNOW: Tones = ['el.water.foam', 'mat.cloud.base', 'mat.cloud.hi'], TIN: Tones = ['ore.tin.dark', 'ore.tin.hi', 'bone.paper'];
const SAND: Tones = ['mat.palestone.dark', 'mat.palestone.base', 'mat.palestone.hi'];

export const BLOOM: Tones = ['bone.dim', 'bone.paper', 'mat.youngleaf.hi'];
export const ROD: PalToken = 'iron.dark';
export const HOLLOW: PalToken = 'mat.rootbark.outline';
export const CORD: Tones = ['mat.fencewood.dark', 'mat.fencewood.hi', 'mat.bamboo.base'];
export const FLAGS: Tones = ['mat.wetbrick.hi', 'mat.dryleaf.hi', 'mat.palestone.hi'];

export const THEMES: Readonly<Record<ThemeKey, Theme>> = {
  trunk: {
    growth: 0.4, grows: [...BARKS, 'bough', 'logtop'],
    haunch: { on: BARKS },
    rib: { on: [...BARKS, 'bough'], share: 0.15 },
    knot: { on: BARKS, share: 0.008 },
    fungus: { on: BARKS, share: 0.045, tones: PALE },
    vine: { on: [...BARKS, 'bough'], reach: 0.27, twine: 3, tones: IVY },
    tuft: { on: ['grass'], share: 0.5, open: 0.02, tones: GRASS, bloom: 0.22 },
    litter: { on: [...BARKS, 'bough', 'grass'], share: 0.05, tones: FALLEN },
    hang: { on: BARKS, kind: 'root', share: 0.05, tones: ROOT },
    spray: { on: ['leaves', 'youngleaf'], share: 0.2, tones: LEAF },
  },
  crown: {
    growth: 0.44, grows: [...BARKS, 'bough', 'logtop'],
    rib: { on: [...BARKS, 'bough'], share: 0.12 },
    knot: { on: [...BARKS, 'bough'], share: 0.008 },
    vine: { on: [...BARKS, 'bough'], reach: 0.36, twine: 3, tones: YOUNG },
    tuft: { on: ['bough'], share: 0, open: 0.02, tones: YOUNG, bloom: 0.6 },
    litter: { on: [...BARKS, 'bough'], share: 0.1, tones: FALLEN },
    hang: { on: ['leaves', 'youngleaf'], kind: 'leaf', share: 0.09, tones: YOUNG },
    spray: { on: ['leaves', 'youngleaf'], share: 0.16, tones: YOUNG },
  },
  desert: {
    growth: 0.42, grows: ['diamond'],
    lip: { on: ['diamond'], broken: 0.14 },
    quoin: { on: ['diamond'] },
    haunch: { on: ['diamond'] },
    stud: { on: ['diamond'], every: 8, row: 4, tones: ['ore.verdigris.dark', 'ore.verdigris.base', 'ore.verdigris.hi'] },
    pane: { on: ['diamond'], beside: 'meteorglass' },
    banner: { on: ['diamond'], from: 22, every: 11, period: 17, long: 4, tones: ['mat.wetbrick.base', 'mat.wetbrick.hi', 'bone.paper'] },
    crystal: { on: ['diamond'], share: 0.05, tones: TIN },
    chips: { on: ['diamond'], share: 0.06, tones: TIN },
    drift: { on: ['diamond', 'sand'], reach: 0.5, tones: SAND },
  },
  ice: {
    growth: 0.46, grows: ['ice'],
    lip: { on: ['stone', 'obsidian', 'flagstone'], broken: 0.2 },
    cap: { on: ['ice', 'stone', 'obsidian', 'flagstone'], reach: 0.56, tones: SNOW },
    quoin: { on: ['stone'] },
    haunch: { on: ['obsidian', 'ice'] },
    crystal: { on: ['ice', 'obsidian', 'stone'], share: 0.05, tones: FROST },
    drift: { on: ['ice', 'stone', 'obsidian', 'flagstone', 'grass'], reach: 0.42, tones: SNOW },
    hang: { on: ['ice', 'stone', 'obsidian'], kind: 'icicle', share: 0.75, tones: FROST },
  },
  mountain: {
    growth: 0.44, grows: ['ashlar', 'stone', 'flagstone', 'rubble', 'loam', 'logtop', 'log'],
    lip: { on: ['ashlar', 'flagstone', 'stone'], broken: 0.24 },
    quoin: { on: ['ashlar'] },
    haunch: { on: ['ashlar', 'flagstone', 'stone'] },
    cap: { on: ['ashlar', 'flagstone', 'stone'], reach: 0.3, tones: SNOW },
    banner: { on: ['ashlar'], from: 0, every: 9, period: 19, long: 3, tones: ['mat.slate.dark', 'mat.slate.base', 'bone.dim'] },
    vine: { on: ['ashlar', 'stone', 'flagstone', 'rubble'], reach: 0.31, tones: IVY },
    tuft: { on: ['ashlar', 'stone', 'flagstone', 'rubble', 'grass'], share: 0.16, open: 0, tones: ['mat.moss.base', 'mat.moss.hi', 'mat.grass.base'], bloom: 0.2 },
    chips: { on: ['ashlar', 'stone', 'flagstone', 'rubble'], share: 0.1, tones: ['mat.ashlar.dark', 'mat.ashlar.dark', 'mat.ashlar.base'] },
    hang: { on: ['ashlar', 'flagstone', 'ice'], kind: 'icicle', share: 0.05, tones: FROST },
  },
  port: {
    growth: 0.4, grows: ['log', 'logtop', 'slate', 'stone', 'flagstone', 'wetbrick'],
    lip: { on: ['slate', 'stone', 'flagstone', 'wetbrick'], broken: 0.16 },
    rope: { on: ['crate'] },
    net: { on: ['log', 'crate', 'raftwood'], every: 5 },
    vine: { on: ['log', 'raftwood', 'palestone'], reach: 0.24, tones: IVY },
    hang: { on: ['slate', 'stone', 'flagstone', 'wetbrick'], kind: 'bunting', share: 0.7, tones: FLAGS },
  },
};

export const THEME_KEYS = Object.keys(THEMES) as readonly ThemeKey[];

const tokensOf = (t: Theme) => Object.values(t).flatMap(v => typeof v === 'object' && 'tones' in v ? [...v.tones] : []);
export const SWATCHES: readonly PalToken[] = [...new Set<PalToken>([...Object.values(THEMES).flatMap(tokensOf), ...BLOOM, ROD, HOLLOW, ...CORD, ...FLAGS, ...HALL_TONES])];
export const SWATCH_PX = 4;
export const SWATCHES_PER_TILE = (TILE_PX / SWATCH_PX) ** 2;
const PLACE = new Map(SWATCHES.map((t, i) => [t, i]));
export const swatchOf = (t: PalToken) => PLACE.get(t)!;

const IDS = new Map(MATERIALS.map((m, i) => [m?.key, i]));
export const onMask = (keys: readonly string[]) => {
  const mask = new Uint8Array(256);
  for (const k of keys) if (IDS.has(k)) mask[IDS.get(k)!] = 1;
  return mask;
};

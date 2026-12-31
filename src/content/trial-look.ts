import { MAT } from './materials';

export const TRIAL_BASE = 128;
export const TRIAL_KEYS = ['brick', 'stone', 'deepstone', 'loam', 'flagstone', 'rubble', 'wetbrick', 'ashlar', 'slate', 'darkbrick', 'palestone', 'meteorglass', 'solarglass', 'obsidian', 'ice', 'moss'] as const;
export const ASHEN = new Set(['deepstone', 'darkbrick', 'meteorglass', 'solarglass', 'obsidian']);
export const TRIAL = { alt: 0, worn: 1, growth: 2, fringe: 3, climb: 4 } as const;

const ROW = new Map(TRIAL_KEYS.map((k, i) => [MAT[k], i]));
export const trialTile = (m: number, kind: number) => {
  const row = ROW.get(m);
  return row === undefined ? -1 : TRIAL_BASE + row * 5 + kind;
};

export interface TrialLook { tiles?: boolean; tint?: boolean; frames?: boolean }

export function mix(x: number, y: number, z: number, s: number) {
  let h = Math.imul(x | 0, 0x9e3779b1) ^ Math.imul(y | 0, 0x85ebca6b) ^ Math.imul(z | 0, 0xc2b2ae35) ^ s;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h ^= h >>> 12;
  h = Math.imul(h, 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

export function cloud(x: number, y: number, z: number, scale: number, s: number) {
  const X = x / scale, Y = y / scale, Z = z / scale, a = Math.floor(X), b = Math.floor(Y), c = Math.floor(Z);
  const f = (t: number) => t * t * (3 - 2 * t), u = f(X - a), v = f(Y - b), w = f(Z - c);
  let n = 0;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++)
    n += mix(a + i, b + j, c + k, s) * (i ? u : 1 - u) * (j ? v : 1 - v) * (k ? w : 1 - w);
  return n;
}

export const GROWTH = [0, 0.4, 0.36, 0.55, 0.34, 0.62, 0.4, 0.42, 0.36, 0.42];
export const floorAt = (y: number) => 9 - Math.floor((y - 6) / 16);

export const FRAME_BASE = 210;
export const FRAME_RAMP = ['', '', 'flagstone', 'stone', 'palestone', 'slate', 'stone', 'slate', 'loam', 'palestone'];

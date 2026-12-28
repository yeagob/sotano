import type { RoomKey } from '../content/book';
import type { PalToken } from '../content/palette';
import { unit, type WallSide } from './dressing-plan';
import type { Pen, RoomKit } from './home-kit';

const SIDES: readonly WallSide[] = ['z-', 'z+', 'x-', 'x+'];
const LOW_RAIL = 3.55, HIGH_RAIL = 4.25;
const PLASTER = 0.012;
const FLOORBOARDS: readonly PalToken[] = ['mat.bough.dark', 'mat.loam.dark'];
const HIGH_ROOMS: readonly RoomKey[] = ['roots-gift', 'roots-door', 'roots-spring'];

export const railOf = (key: RoomKey): number => key === 'roots-hall' || key === 'roots-step' ? HIGH_RAIL : LOW_RAIL;

const length = (side: WallSide) => side === 'z-' || side === 'z+' ? 13 : 7;

const plaster = (p: Pen, y0: number, y1: number, tok: PalToken) => p(-0.5, y0, 0, 0.5, y1, PLASTER, tok);

function walls(k: RoomKit, key: RoomKey, rail: number) {
  for (const side of SIDES) for (let i = 0; i < length(side); i++) {
    for (let j = 0; j < k.room.height; j++) {
      const cut = rail - j;
      k.clad(side, i + 0.5, j, 1, 1, PLASTER, p => {
        if (cut > 0) plaster(p, 0, Math.min(1, cut), 'mat.loam.base');
        if (cut < 1) plaster(p, Math.max(0, cut), 1, 'mat.loam.dark');
      }, true);
    }
    if (k.grounded(side, i)) k.clad(side, i + 0.5, 0, 1, 0.22, 0.06, p => {
      p(-0.5, 0, 0, 0.5, 0.19, 0.06, 'mat.crate.dark');
      p(-0.5, 0.19, 0, 0.5, 0.22, 0.045, 'mat.crate.base');
    }, true);
    k.clad(side, i + 0.5, rail, 1, 0.15, 0.1, p => {
      p(-0.5, 0, 0, 0.5, 0.11, 0.1, 'mat.rootbark.base');
      p(-0.5, 0.11, 0, 0.5, 0.15, 0.12, 'mat.rootbark.hi');
    });
  }
  if (HIGH_ROOMS.includes(key)) k.steps(p => plaster(p, 0, 1, 'mat.loam.dark'));
}

function floor(k: RoomKit) {
  const cells: [number, number][] = [];
  for (let c = 0; c < 13; c++) for (let r = 0; r < 7; r++) cells.push([c, r]);
  for (const i of [5, 6, 7]) cells.push([i, -1], [i, 7]);
  for (const i of [2, 3, 4]) cells.push([-1, i], [13, i]);
  for (const [c, r] of cells) k.tile(c, r, p => {
    p(-0.5, 0, -0.5, 0.5, 0.004, 0.5, 'mat.crate.outline');
    for (let b = 0; b < 2; b++) {
      const row = r * 2 + b, along = c + 5 + (row + 2) * 3 % 5, run = Math.floor(along / 5), start = along % 5 === 0;
      const tok = FLOORBOARDS[Math.floor(unit(k.room.id, row, run) * FLOORBOARDS.length)]!;
      p(-0.5 + (start ? 0.03 : 0), 0.004, -0.5 + b * 0.5, 0.5, 0.015, -0.03 + b * 0.5, tok);
    }
  });
}

function timber(k: RoomKit, key: RoomKey, rail: number) {
  for (const [side, u, other, v] of [['x-', 6.91, 'z+', 0.09], ['x+', 0.09, 'z-', 12.91]] as const) {
    if (k.fits(side, u, 0, 0.18, rail) && k.fits(other, v, 0, 0.18, rail)) for (let j = 0; j < rail; j++) {
      const top = Math.min(1, rail - j);
      k.clad(side, u, j, 0.18, top, 0.18, p => p(-0.09, 0, 0, 0.09, top, 0.18, 'mat.rootbark.base'), true);
    }
  }
  if (key === 'roots-crates') return;
  for (const [side, u, col, row] of [['x-', 0.17, 0, 0], ['x-', 6.83, 0, 6], ['x+', 0.17, 12, 0], ['x+', 6.83, 12, 6]] as const) {
    const top = k.ceilingOf(col, row);
    if (top > rail) k.clad(side, u, rail, 0.34, top - rail, 0.34, p => p(-0.17, 0, 0, 0.17, top - rail, 0.34, 'mat.rootbark.dark'));
  }
  if (key === 'roots-door' || key === 'roots-spring') return;
  for (const col of key === 'roots-gift' ? [2, 10] : [2, 6, 10]) {
    for (let r = 0; r < 7; r++) {
      const here = k.ceilingOf(col, r), next = r < 6 ? k.ceilingOf(col, r + 1) : here, before = r > 0 ? k.ceilingOf(col, r - 1) : here;
      k.beam(col, r, p => {
        p(-0.18, -0.25, -0.5, 0.18, 0, 0.5, 'mat.rootbark.base');
        p(-0.14, -0.28, -0.5, 0.14, -0.25, 0.5, 'mat.rootbark.hi');
        if (next > here) p(-0.18, -0.25, 0.5, 0.18, next - here, 0.72, 'mat.rootbark.base');
        if (before > here) p(-0.18, -0.25, -0.72, 0.18, before - here, -0.5, 'mat.rootbark.base');
      });
    }
    for (const [side, row] of [['z-', 0], ['z+', 6]] as const) {
      const v = rail + 0.15, top = k.ceilingOf(col, row) - 0.25, h = (top - v) / 3;
      if (h > 0.05) k.clad(side, col + 0.5, v, 0.36, top - v, 0.36, p => {
        for (let i = 0; i < 3; i++) p(-0.18, i * h, 0, 0.18, (i + 1) * h, 0.12 * (i + 1), i === 2 ? 'mat.rootbark.base' : 'mat.rootbark.dark');
      });
    }
  }
}

function trenches(k: RoomKit) {
  k.flanks(p => plaster(p, 0, 1, 'mat.loam.outline'));
}

export function architecture(k: RoomKit, key: RoomKey) {
  const rail = railOf(key);
  walls(k, key, rail);
  floor(k);
  trenches(k);
  if (key !== 'roots-crates') for (let c = 0; c < 13; c++) for (let r = 0; r < 7; r++) k.beam(c, r, p => p(-0.5, -PLASTER, -0.5, 0.5, 0, 0.5, 'mat.loam.dark'), true);
  timber(k, key, rail);
}

export type Bend = readonly [side: WallSide, u: number, v: number, girth: number];

function limb(k: RoomKit, a: Bend, b: Bend, seed: number) {
  const [side, u0, v0, g0] = a, [, u1, v1, g1] = b, span = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(span / 0.25));
  const up = Math.abs(v1 - v0) > Math.abs(u1 - u0);
  const bark: PalToken = seed % 2 ? 'mat.rootbark.hi' : 'mat.rootbark.base';
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, g = g0 + (g1 - g0) * t, sway = Math.sin(t * Math.PI * 1.5 + seed) * 0.12, step = span / n + 0.05;
    const u = u0 + (u1 - u0) * t + (up ? sway : 0), v = v0 + (v1 - v0) * t + (up ? 0 : sway);
    const w = up ? g : step + Math.abs(u1 - u0) / n * 0.1, h = up ? step : g, deep = v > 2.6 ? Math.min(0.45, g * 0.9) : Math.min(0.2, g * 0.7);
    k.clad(side, u, v - h / 2, w, h, deep, p => {
      p(-w / 2, 0, 0, w / 2, h, deep * 0.7, 'mat.rootbark.base');
      if (up) {
        p(-w * 0.32, 0, 0, w * 0.32, h, deep * 0.92, bark);
        p(-w * 0.28, 0, 0, -w * 0.05, h, deep, 'mat.rootbark.hi');
      } else {
        p(-w / 2, h * 0.2, 0, w / 2, h * 0.84, deep * 0.92, bark);
        p(-w / 2, h * 0.55, 0, w / 2, h * 0.8, deep, 'mat.rootbark.hi');
      }
    });
  }
}

export function root(k: RoomKit, seed: number, ...limbs: readonly (readonly Bend[])[]) {
  limbs.forEach((bends, l) => bends.slice(1).forEach((b, i) => { if (b[0] === bends[i]![0]) limb(k, bends[i]!, b, seed + l * 31 + i * 7); }));
}

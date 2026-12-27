import type { PalToken } from '../content/palette';
import { unit } from './dressing-plan';
import type { Pen, Prop } from './home-kit';

export const T = 1 / 16;

export interface Wood { readonly line: PalToken; readonly dark: PalToken; readonly base: PalToken; readonly hi: PalToken }
export const OAK: Wood = { line: 'mat.rootbark.outline', dark: 'mat.crate.outline', base: 'mat.crate.dark', hi: 'mat.crate.base' };
export const HONEY: Wood = { line: 'mat.crate.outline', dark: 'mat.bough.outline', base: 'mat.bough.dark', hi: 'mat.bough.base' };
export const ROOT: Wood = { line: 'mat.rootbark.outline', dark: 'mat.rootbark.dark', base: 'mat.rootbark.base', hi: 'mat.rootbark.hi' };

export interface Weave { readonly dark: PalToken; readonly base: PalToken; readonly hi: PalToken; readonly thread: PalToken }
export const INDIGO: Weave = { dark: 'cloth.cuff', base: 'cloth.base', hi: 'cloth.hi', thread: 'bone.dim' };
export const CLAY: Weave = { dark: 'mat.dirt.dark', base: 'copper.dark', hi: 'copper.base', thread: 'bone.dim' };
export const FERN: Weave = { dark: 'mat.leaf.outline', base: 'mat.leaf.dark', hi: 'mat.leaf.base', thread: 'bone.dim' };
export const PLUM: Weave = { dark: 'mat.darkbrick.dark', base: 'mat.darkbrick.base', hi: 'mat.slate.hi', thread: 'bone.paper' };
export const TEAL: Weave = { dark: 'mat.wetbrick.dark', base: 'mat.wetbrick.base', hi: 'mat.wetbrick.hi', thread: 'bone.paper' };
export const LINEN: Weave = { dark: 'mat.loam.dark', base: 'mat.loam.hi', hi: 'bone.faded', thread: 'copper.dark' };

export const at = (p: Pen, x: number, y: number, z: number, scale = 1): Pen =>
  (x0, y0, z0, x1, y1, z1, tok, lit) => p(x + x0 * scale, y + y0 * scale, z + z0 * scale, x + x1 * scale, y + y1 * scale, z + z1 * scale, tok, lit);

export function board(p: Pen, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, wood: Wood, seed = 1) {
  const sx = Math.abs(x1 - x0), sy = Math.abs(y1 - y0), sz = Math.abs(z1 - z0);
  const tones = [wood.base, wood.hi, wood.base, wood.dark, wood.base, wood.hi] as const;
  const across = sy >= sx && sy >= sz ? (sx >= sz ? 'x' : 'z') : sx >= sz ? (sy >= sz ? 'y' : 'z') : (sy >= sx ? 'y' : 'x');
  const span = across === 'x' ? sx : across === 'y' ? sy : sz;
  const n = Math.max(1, Math.round(span / (2 * T)));
  let last = -1;
  for (let i = 0; i < n; i++) {
    let k = Math.floor(unit(seed, i, Math.round(x0 * 16), Math.round(y0 * 16)) * tones.length);
    if (k === last) k = (k + 1) % tones.length;
    last = k;
    const a = i / n, b = (i + 1) / n, tok = n === 1 ? wood.base : tones[k]!;
    if (across === 'x') p(x0 + (x1 - x0) * a, y0, z0, x0 + (x1 - x0) * b, y1, z1, tok);
    else if (across === 'y') p(x0, y0 + (y1 - y0) * a, z0, x1, y0 + (y1 - y0) * b, z1, tok);
    else p(x0, y0, z0 + (z1 - z0) * a, x1, y1, z0 + (z1 - z0) * b, tok);
  }
}

export function art(p: Pen, rows: readonly string[], map: Readonly<Record<string, PalToken>>, px: number, z0: number, z1: number, lit = false) {
  const h = rows.length;
  rows.forEach((row, r) => {
    const w = row.length;
    for (let c = 0; c < w;) {
      const ch = row[c]!, tok = map[ch];
      let e = c + 1;
      while (e < w && row[e] === ch) e++;
      if (tok) p((c - w / 2) * px, (h - 1 - r) * px, z0, (e - w / 2) * px, (h - r) * px, z1, tok, lit);
      c = e;
    }
  });
}

export function disc(p: Pen, r: number, z0: number, z1: number, tok: PalToken, px = T, inner = 0, lit = false) {
  const n = Math.ceil(r / px);
  for (let j = -n; j < n; j++) {
    const y = (j + 0.5) * px, a = r * r - y * y;
    if (a <= 0) continue;
    const o = Math.round(Math.sqrt(a) / px) * px;
    if (o <= 0) continue;
    const q = inner * inner - y * y, i = q > 0 ? Math.round(Math.sqrt(q) / px) * px : 0;
    if (i > 0) { if (o > i) { p(-o, j * px, z0, -i, (j + 1) * px, z1, tok, lit); p(i, j * px, z0, o, (j + 1) * px, z1, tok, lit); } }
    else p(-o, j * px, z0, o, (j + 1) * px, z1, tok, lit);
  }
}

export const candle = (h = 0.25): Prop => p => {
  p(-0.09, 0, -0.09, 0.09, 0.03, 0.09, 'brass.dark');
  p(-0.05, 0.03, -0.05, 0.05, h, 0.05, 'bone.paper');
  p(-0.055, h - 0.07, 0.01, -0.02, h - 0.01, 0.055, 'bone.dim');
  p(-0.022, h, -0.022, 0.022, h + 0.1, 0.022, 'light.hot', true);
  p(-0.012, h + 0.1, -0.012, 0.012, h + 0.15, 0.012, 'light.ember', true);
};

export const roundDoor = (wood: Wood, trim: PalToken, vines?: Weave): Prop => p => {
  const px = 1 / 8, outer = 2.02, inner = 1.72;
  for (let j = 0; j < 30; j++) for (let i = -17; i < 17; i++) {
    const x = (i + 0.5) * px, y = (j + 0.5) * px, d = Math.hypot(x, y - 1.42);
    const open = Math.abs(x) < 1.5 && y < 3;
    if (d >= outer || (open && d < inner)) continue;
    if (y < 1 && open) continue;
    const a = Math.floor((Math.atan2(y - 1.42, x) + Math.PI) / (Math.PI / 9));
    const seam = d > outer - px, z = open ? 0.03 : 0;
    const tok = seam ? wood.dark : d < inner + 0.02 && !open ? wood.hi : a % 2 ? wood.base : wood.hi;
    p(i * px, j * px, z, (i + 1) * px, (j + 1) * px, seam ? 0.1 : 0.17, tok);
  }
  for (const s of [-1, 1]) for (const v of [0.95, 2.1]) p(s * 1.72 - 0.05, v, 0.17, s * 1.72 + 0.05, v + 0.1, 0.2, trim);
  p(-0.14, 3.06, 0.17, 0.14, 3.34, 0.23, trim);
  p(-0.08, 3.12, 0.23, 0.08, 3.28, 0.26, wood.line);
  if (vines) for (let k = 0; k < 26; k++) {
    const th = Math.PI * (0.04 + 0.92 * k / 25), r = 1.9 + 0.13 * Math.sin(k * 1.7);
    const x = Math.cos(th) * r, y = 1.42 + Math.sin(th) * r, s = 0.07 + 0.05 * unit(k, 5);
    p(x - s, y - s, 0.17, x + s, y + s, 0.21 + 0.05 * unit(k, 9), k % 3 ? vines.base : vines.hi);
    if (k % 5 === 2) p(x - 0.04, y - 0.04, 0.24, x + 0.04, y + 0.04, 0.3, 'bone.paper');
  }
};

export const wainscot = (wood: Wood, seed: number, h = 0.88): Prop => p => {
  for (let i = 0; i < 4; i++) {
    const x = -0.5 + i / 4, k = unit(seed, i);
    p(x, 0.1, 0, x + 0.25 - 0.02, h - 0.08, 0.045, k < 0.3 ? wood.dark : k < 0.75 ? wood.base : wood.hi);
    if (k > 0.8) p(x + 0.08, 0.3 + k * 0.2, 0.045, x + 0.14, 0.36 + k * 0.2, 0.05, wood.dark);
  }
  p(-0.5, 0.1, 0, 0.5, h - 0.08, 0.02, wood.line);
  p(-0.5, 0, 0, 0.5, 0.12, 0.09, wood.dark);
  p(-0.5, h - 0.08, 0, 0.5, h, 0.1, wood.hi);
};

export const post = (wood: Wood, h: number): Prop => p => {
  board(p, -0.16, 0, 0, 0.16, h, 0.16, wood, 3);
  p(-0.22, 0, 0, 0.22, 0.16, 0.22, wood.dark);
  p(-0.22, h - 0.2, 0, 0.22, h, 0.26, wood.dark);
};

export const frame = (w: number, h: number, wood: Wood, fill?: Prop): Prop => p => {
  const e = 0.08;
  p(-w / 2, 0, 0, w / 2, e, 0.09, wood.dark);
  p(-w / 2, h - e, 0, w / 2, h, 0.09, wood.hi);
  p(-w / 2, e, 0, -w / 2 + e, h - e, 0.09, wood.base);
  p(w / 2 - e, e, 0, w / 2, h - e, 0.09, wood.base);
  if (fill) fill(at(p, 0, e, 0));
};

const WONDER = [
  '............', '.aa......aa.', 'abba....abba', 'abbbacc.abba', '.abbbccbbba.', '..abbccbba..', '..abbccbba..', '.abba..abba.', '.aba....aba.', '..a......a..', '............',
];
const ROOTLING = [
  '....l..l....', '.....ll.....', '....l..l....', '...rrrrrr...', '..rrrrrrrr..', '..rerrrerr..', '..rrrrrrrr..', '...rrrrrr...', '...r.rr.r...', '..r..rr..r..', '............',
];
const MOSSLING = [
  '............', '....gggg....', '..ggmmggg...', '.ggmmmmggg..', '.gmmmmmmgg..', 'ggmemmemmgg.', 'gmmmmmmmmgg.', 'gmmmmmmmmmg.', '.gggggggggg.', '..k..k..k...', '............',
];
const SELF = [
  '............', '....hhhh....', '...hhhhhh...', '...hhhhhh...', '...hhhhhh...', '....ssss....', '...cccccc...', '..cccccccc..', '..cccccccc..', '..cccccccc..', '..cccccccc..',
];
export type Sitter = 'wonder' | 'rootling' | 'mossling' | 'self';
const SITTERS: Record<Sitter, { rows: readonly string[]; map: Readonly<Record<string, PalToken>>; ground: PalToken }> = {
  wonder: { rows: WONDER, map: { a: 'bone.dim', b: 'bone.paper', c: 'mat.crate.dark' }, ground: 'mat.wetbrick.dark' },
  rootling: { rows: ROOTLING, map: { l: 'mat.youngleaf.hi', r: 'mat.bough.base', e: 'ink.void' }, ground: 'mat.loam.outline' },
  mossling: { rows: MOSSLING, map: { g: 'mat.leaf.base', m: 'mat.youngleaf.base', e: 'ink.void', k: 'mat.leaf.dark' }, ground: 'mat.darkbrick.dark' },
  self: { rows: SELF, map: { h: 'mat.crate.dark', s: 'skin.t3', c: 'cloth.base' }, ground: 'mat.loam.dark' },
};

export const portrait = (who: Sitter, wood: Wood): Prop => {
  const s = SITTERS[who];
  return frame(0.92, 0.86, wood, p => {
    p(-0.4, 0, 0, 0.4, 0.7, 0.02, s.ground);
    art(at(p, 0, 0.02, 0), s.rows, s.map, T, 0.02, 0.04);
  });
};

export const drawing = (rows: readonly string[], map: Readonly<Record<string, PalToken>>): Prop => p => {
  const w = rows[0]!.length * T + 0.12, h = rows.length * T + 0.12;
  p(-w / 2, 0, 0, w / 2, h, 0.012, 'bone.paper');
  art(at(p, 0, 0.06, 0), rows, map, T, 0.012, 0.02);
  p(-0.03, h - 0.05, 0.012, 0.03, h + 0.01, 0.04, 'copper.base');
};

export const DRAWINGS = {
  house: { rows: ['.....dd.....', '...dddddd...', '.dddddddddd.', 'dwwwwwwwwwwd', '.wwwkkkkwww.', '.wykkkkkkyw.', '.wwkkkkkkww.', '.wwkkkkkkww.', 'gggggggggggg'], map: { d: 'mat.leaf.base', w: 'mat.loam.hi', k: 'cloth.base', y: 'light.gold', g: 'mat.leaf.dark' } },
  tree: { rows: ['...gggggg...', '.gggggggggg.', 'ggghggghgggg', '.gggggggggg.', '....tttt....', '....tttt....', '...tttttt...', '.t.t.tt.t.t.', 't..t.tt..t.t'], map: { g: 'mat.leaf.base', h: 'light.gold', t: 'mat.crate.base' } },
  friends: { rows: ['............', '.bb.......l.', 'bbbb.hh..rr.', '.bb..ss..rr.', '....cccc.rr.', 'mm..cccc....', 'mmm.cccc....', 'mmm..cc.....', '............'], map: { b: 'mat.slate.hi', h: 'mat.crate.dark', s: 'skin.t3', c: 'cloth.base', r: 'mat.bough.base', l: 'mat.leaf.hi', m: 'mat.leaf.base' } },
  sun: { rows: ['..y..yy..y..', '...y....y...', 'y...yyyy...y', '...yyyyyy...', '...yyyyyy...', 'y...yyyy...y', '...y....y...', '..y..yy..y..', '............'], map: { y: 'light.ember' } },
} as const satisfies Record<string, { rows: readonly string[]; map: Record<string, PalToken> }>;

export const nightWindow = (wood: Wood, r = 0.95, seed = 1, curtain?: Weave): Prop => p => {
  const c = at(p, 0, r + 0.12, 0);
  disc(c, r, 0.004, 0.02, 'cloth.cuff');
  const low = at(c, 0, 0, 0);
  for (let j = -15; j < -3; j++) {
    const y = j * T, half = Math.sqrt(Math.max(0, (r - 0.05) ** 2 - y * y));
    const w = Math.floor(half / T) * T;
    low(-w, y, 0.02, w, y + T, 0.024, j < -9 ? 'mat.slate.dark' : j < -6 ? 'cloth.base' : 'cloth.cuff');
  }
  for (let i = 0; i < 12; i++) {
    const a = unit(seed, i, 1) * Math.PI * 2, d = Math.sqrt(unit(seed, i, 2)) * r * 0.78;
    const x = Math.round(Math.cos(a) * d / T) * T, y = Math.round(Math.sin(a) * d / T) * T;
    if (y > -0.1) c(x, y, 0.024, x + T * 0.6, y + T * 0.6, 0.03, i % 3 ? 'bone.dim' : 'bone.paper', true);
  }
  art(at(c, r * 0.32, r * 0.2, 0), ['.mm.', 'mm..', 'mm..', '.mm.'], { m: 'light.core' }, T, 0.024, 0.032, true);
  for (let i = 0; i < 16; i++) {
    const a = -r * 0.72 + i * r * 0.09, h = 0.06 + 0.1 * Math.abs(Math.sin(i * 1.3 + seed));
    c(a, -r * 0.66, 0.024, a + r * 0.09, -r * 0.66 + h, 0.034, 'mat.leaf.outline');
  }
  disc(c, r + 0.14, 0, 0.12, wood.base, T, r);
  disc(c, r + 0.19, 0, 0.07, wood.dark, T, r + 0.14);
  c(-0.03, -r, 0.02, 0.03, r, 0.07, wood.dark);
  c(-r, -0.03, 0.02, r, 0.03, 0.068, wood.dark);
  board(c, -r * 0.8, -r - 0.18, 0, r * 0.8, -r - 0.08, 0.26, wood, 7);
  if (curtain) {
    p(-r - 0.3, 2 * r + 0.24, 0.1, r + 0.3, 2 * r + 0.3, 0.16, wood.line);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
      const x = s * (r + 0.26 - i * 0.085), len = 1.75 * r - (i > 2 ? (i - 2) * 0.35 : 0);
      p(x - 0.045, 2 * r + 0.24 - len, 0.1, x + 0.045, 2 * r + 0.24, i % 2 ? 0.2 : 0.16, i % 2 ? curtain.hi : curtain.base);
    }
  }
};

export const hearth = (stone: readonly [PalToken, PalToken, PalToken], wood: Wood): Prop => p => {
  const [dark, base, hi] = stone;
  p(-0.62, 0.08, 0, 0.62, 1.18, 0.11, 'ink.void');
  for (const s of [-1, 1]) for (let j = 0; j < 5; j++) {
    const w = j % 2 ? 0.36 : 0.42, tok = [base, hi, dark, base, hi][j]!;
    p(s * 0.62, j * 0.26, 0, s * (0.62 + w), j * 0.26 + 0.245, 0.4 + (j % 2) * 0.03, tok);
  }
  for (let i = -3; i <= 3; i++) {
    const y = 1.22 - Math.abs(i) * 0.055;
    p(i * 0.19 - 0.09, y - 0.14, 0, i * 0.19 + 0.09, y + 0.2, 0.42, i === 0 ? hi : i % 2 ? base : dark);
  }
  p(-1.04, 0, 0, 1.04, 0.08, 0.62, dark);
  for (let i = 0; i < 5; i++) p(-1.02 + i * 0.41, 0.08, 0.02, -0.64 + i * 0.41, 0.1, 0.6, i % 2 ? base : hi);
  board(p, -1.12, 1.42, 0, 1.12, 1.55, 0.52, wood, 11);
  for (let j = 0; j < 5; j++) {
    const w = 0.72 - j * 0.045;
    p(-w, 1.55 + j * 0.28, 0, w, 1.55 + j * 0.28 + 0.265, 0.3 - j * 0.02, [base, dark, hi, base, dark][j]!);
  }
  p(-0.36, 0.1, 0.12, 0.36, 0.2, 0.24, wood.dark);
  p(-0.3, 0.2, 0.08, 0.26, 0.29, 0.18, wood.line);
  p(-0.28, 0.1, 0.24, 0.3, 0.19, 0.33, wood.base);
  p(-0.2, 0.18, 0.2, 0.2, 0.22, 0.3, 'light.dusk', true);
  for (const s of [-0.45, 0.45]) p(s - 0.03, 0.1, 0.28, s + 0.03, 0.42, 0.34, 'iron.dark');
  candle(0.22)(at(p, -0.86, 1.55, 0.3));
  candle(0.14)(at(p, -0.68, 1.55, 0.36));
  p(0.62, 1.55, 0.18, 0.92, 1.78, 0.36, 'copper.base');
  p(0.67, 1.78, 0.22, 0.87, 1.83, 0.32, 'copper.hi');
  p(0.52, 1.66, 0.24, 0.62, 1.72, 0.3, 'copper.dark');
};

const SPINES: readonly PalToken[] = ['cloth.base', 'mat.wetbrick.base', 'copper.dark', 'mat.leaf.base', 'mat.darkbrick.base', 'mat.crate.hi', 'bone.dim', 'mat.slate.base'];
export function books(p: Pen, x0: number, x1: number, y: number, z0: number, z1: number, seed: number, tall = 0.36) {
  for (let x = x0, i = 0; x < x1 - 0.05; i++) {
    const w = Math.min(0.05 + 0.05 * unit(seed, i, 3), x1 - x), h = tall * (0.7 + 0.3 * unit(seed, i, 4));
    if (unit(seed, i, 5) > 0.08) {
      const tok = SPINES[Math.floor(unit(seed, i, 6) * SPINES.length)]!;
      p(x, y, z0, x + w - 0.008, y + h, z1, tok);
      if (i % 3 === 0) p(x, y + h * 0.65, z1, x + w - 0.008, y + h * 0.75, z1 + 0.006, 'brass.hi');
    }
    x += w;
  }
}

export const bookcase = (w: number, h: number, wood: Wood, seed: number, depth = 0.34): Prop => p => {
  p(-w / 2, 0, 0, w / 2, h, 0.03, wood.line);
  for (const s of [-1, 1]) board(p, s * w / 2, 0, 0, s * (w / 2 - 0.08), h, depth, wood, seed);
  const n = Math.max(1, Math.round(h / 0.52)), step = (h - 0.08) / n;
  for (let i = 0; i <= n; i++) p(-w / 2 + 0.08, i * step, 0, w / 2 - 0.08, i * step + 0.07, depth, i % 2 ? wood.base : wood.hi);
  for (let i = 0; i < n; i++) books(p, -w / 2 + 0.1, w / 2 - 0.1, i * step + 0.07, 0.06, depth - 0.05, seed + i * 7, step * 0.78);
};

const JARS: readonly PalToken[] = ['mat.bough.hi', 'copper.base', 'mat.leaf.hi', 'mat.slate.base', 'bone.dim', 'mat.youngleaf.base'];
export function jars(p: Pen, x0: number, x1: number, y: number, z: number, seed: number) {
  for (let x = x0 + 0.12, i = 0; x < x1 - 0.08; x += 0.26, i++) {
    const h = 0.2 + 0.12 * unit(seed, i, 1), tok = JARS[Math.floor(unit(seed, i, 2) * JARS.length)]!;
    p(x - 0.09, y, z - 0.09, x + 0.09, y + h, z + 0.09, tok);
    p(x - 0.09, y + h * 0.3, z + 0.09, x + 0.09, y + h * 0.7, z + 0.097, 'bone.paper');
    p(x - 0.07, y + h, z - 0.07, x + 0.07, y + h + 0.05, z + 0.07, i % 2 ? 'mat.crate.dark' : 'bone.dim');
  }
}

export const larder = (w: number, h: number, wood: Wood, seed: number): Prop => p => {
  for (const s of [-1, 1]) board(p, s * w / 2, 0, 0, s * (w / 2 - 0.08), h, 0.36, wood, seed);
  const n = Math.max(1, Math.round(h / 0.6)), step = (h - 0.07) / n;
  for (let i = 0; i <= n; i++) p(-w / 2 + 0.08, i * step, 0, w / 2 - 0.08, i * step + 0.07, 0.36, i % 2 ? wood.base : wood.hi);
  for (let i = 0; i < n; i++) jars(p, -w / 2 + 0.1, w / 2 - 0.1, i * step + 0.07, 0.2, seed + i);
};

export const shelf = (w: number, wood: Wood, load: Prop): Prop => p => {
  board(p, -w / 2, 0, 0, w / 2, 0.07, 0.34, wood, 5);
  for (const s of [-1, 1]) { p(s * (w / 2 - 0.16) - 0.04, -0.2, 0, s * (w / 2 - 0.16) + 0.04, 0, 0.07, wood.dark); p(s * (w / 2 - 0.16) - 0.04, -0.08, 0.07, s * (w / 2 - 0.16) + 0.04, 0, 0.24, wood.dark); }
  load(at(p, 0, 0.07, 0.17));
};

export const potPlant = (leaf: Weave, s = 1): Prop => q => {
  const p = at(q, 0, 0, 0, s);
  p(-0.12, 0, -0.12, 0.12, 0.2, 0.12, 'copper.base');
  p(-0.15, 0.16, -0.15, 0.15, 0.24, 0.15, 'copper.hi');
  p(-0.11, 0.24, -0.11, 0.11, 0.25, 0.11, 'mat.dirt.dark');
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = 0.04 + 0.13 * (i / 9), h = 0.3 + 0.32 * unit(i, 77);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    p(x - 0.02, 0.24, z - 0.02, x + 0.02, 0.24 + h, z + 0.02, leaf.dark);
    p(x - 0.07, 0.2 + h, z - 0.05, x + 0.07, 0.28 + h, z + 0.05, i % 2 ? leaf.base : leaf.hi);
  }
};

export const armchair = (c: Weave, wood: Wood): Prop => p => {
  for (const x of [-0.38, 0.38]) for (const z of [-0.34, 0.34]) p(x - 0.05, 0, z - 0.05, x + 0.05, 0.14, z + 0.05, wood.dark);
  p(-0.44, 0.12, -0.4, 0.44, 0.3, 0.42, c.dark);
  p(-0.3, 0.3, -0.24, 0.3, 0.44, 0.44, c.hi);
  p(-0.42, 0.3, -0.42, 0.42, 1.05, -0.2, c.base);
  p(-0.34, 1.05, -0.4, 0.34, 1.14, -0.22, c.base);
  p(-0.26, 0.5, -0.2, 0.26, 0.96, -0.14, c.hi);
  for (const s of [-1, 1]) { p(s * 0.3, 0.3, -0.22, s * 0.46, 0.62, 0.4, c.base); p(s * 0.29, 0.62, -0.22, s * 0.48, 0.7, 0.43, c.hi); }
  for (const x of [-0.12, 0.12]) p(x - 0.025, 0.7, -0.14, x + 0.025, 0.75, -0.125, c.thread);
  p(-0.31, 0.44, 0.0, -0.05, 0.47, 0.45, c.thread);
};

export const stool = (wood: Wood, load?: Prop, h = 0.5, r = 0.32): Prop => p => {
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p(x! * r * 0.6 - 0.04, 0, z! * r * 0.6 - 0.04, x! * r * 0.6 + 0.04, h - 0.07, z! * r * 0.6 + 0.04, wood.dark);
  p(-r, h - 0.07, -r * 0.66, r, h, r * 0.66, wood.base);
  p(-r * 0.66, h - 0.071, -r, r * 0.66, h + 0.001, r, wood.hi);
  load?.(at(p, 0, h, 0));
};

export const stump = (load?: Prop, h = 0.52): Prop => p => {
  p(-0.22, 0, -0.3, 0.22, h, 0.3, 'mat.rootbark.base');
  p(-0.3, 0, -0.22, 0.3, h - 0.001, 0.22, 'mat.rootbark.dark');
  p(-0.2, h, -0.26, 0.2, h + 0.02, 0.26, 'mat.bough.hi');
  p(-0.26, h, -0.2, 0.26, h + 0.019, 0.2, 'mat.bough.base');
  p(-0.08, h + 0.02, -0.08, 0.08, h + 0.024, 0.08, 'mat.bough.dark');
  for (const [x, z] of [[-0.34, 0.1], [0.32, -0.14], [0.08, 0.34], [-0.12, -0.34]]) p(x! - 0.08, 0, z! - 0.08, x! + 0.08, 0.12, z! + 0.08, 'mat.rootbark.hi');
  load?.(at(p, 0, h + 0.02, 0));
};

export const teaSet: Prop = p => {
  p(-0.12, 0, -0.1, 0.08, 0.16, 0.1, 'mat.wetbrick.hi');
  p(-0.08, 0.16, -0.06, 0.04, 0.19, 0.06, 'bone.dim');
  p(0.08, 0.07, -0.02, 0.15, 0.13, 0.02, 'mat.wetbrick.base');
  p(0.17, 0, 0.06, 0.25, 0.07, 0.14, 'bone.paper');
  p(-0.24, 0, 0.1, -0.16, 0.07, 0.18, 'bone.paper');
};

export const bed = (c: Weave, wood: Wood, patch?: readonly Weave[]): Prop => p => {
  for (const x of [-0.95, 0.95]) for (const z of [0.06, 0.88]) p(x - 0.06, 0, z - 0.05, x + 0.06, x < 0 ? 0.95 : 0.6, z + 0.05, wood.dark);
  board(p, -0.98, 0.25, 0.08, -0.9, 0.86, 0.86, wood, 21);
  board(p, 0.9, 0.2, 0.08, 0.98, 0.5, 0.86, wood, 22);
  p(-0.9, 0.16, 0.06, 0.9, 0.26, 0.9, wood.base);
  p(-0.89, 0.26, 0.08, 0.89, 0.4, 0.88, 'bone.dim');
  p(-0.84, 0.4, 0.18, -0.46, 0.5, 0.78, 'bone.paper');
  p(-0.42, 0.4, 0.06, 0.89, 0.46, 0.91, c.base);
  p(-0.42, 0.2, 0.9, 0.89, 0.44, 0.93, c.dark);
  p(-0.5, 0.41, 0.07, -0.3, 0.48, 0.905, c.hi);
  if (patch) for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
    const w = patch[(i * 3 + j * 5) % patch.length]!, x = -0.3 + i * 0.2, z = 0.06 + j * 0.21;
    p(x + 0.01, 0.46, z + 0.01, x + 0.19, 0.468, z + 0.2, (i + j) % 2 ? w.base : w.hi);
    if (j === 3) p(x + 0.01, 0.22, 0.93, x + 0.19, 0.42, 0.936, (i + j) % 2 ? w.hi : w.base);
  }
};

export const rugTile = (tone: (u: number, v: number) => PalToken | undefined, x: number, z: number, n = 8): Prop => p => {
  for (let j = 0; j < n; j++) for (let i = 0; i < n;) {
    const tok = tone(x + (i + 0.5) / n, z + (j + 0.5) / n);
    let e = i + 1;
    while (e < n && tone(x + (e + 0.5) / n, z + (j + 0.5) / n) === tok) e++;
    if (tok) p(-0.5 + i / n, 0, -0.5 + j / n, -0.5 + e / n, 0.03, -0.5 + (j + 1) / n, tok);
    i = e;
  }
};

export const ovalRug = (cx: number, cz: number, rx: number, rz: number, bands: readonly PalToken[]) => (u: number, v: number): PalToken | undefined => {
  const d = Math.hypot((u - cx) / rx, (v - cz) / rz);
  return d >= 1 ? undefined : bands[Math.floor(d * bands.length)];
};

export const patchRug = (x0: number, z0: number, x1: number, z1: number, patch: readonly Weave[]) => (u: number, v: number): PalToken | undefined => {
  if (u < x0 || u > x1 || v < z0 || v > z1) return undefined;
  if (u - x0 < 0.125 || x1 - u < 0.125 || v - z0 < 0.125 || z1 - v < 0.125) return Math.floor((u + v) * 4) % 2 ? 'bone.dim' : 'bone.faded';
  const i = Math.floor((u - x0) * 1.6), j = Math.floor((v - z0) * 1.6), w = patch[(i * 5 + j * 3) % patch.length]!;
  const fu = ((u - x0) * 1.6) % 1, fv = ((v - z0) * 1.6) % 1, k = (i + j) % 3;
  if (k === 0) return Math.abs(fu - 0.5) + Math.abs(fv - 0.5) < 0.36 ? w.thread : w.base;
  if (k === 1) return Math.floor(fu * 4) % 2 ? w.hi : w.base;
  return w.base;
};

export const leafRug = (seed: number, density = 0.5) => (u: number, v: number): PalToken | undefined => {
  const k = unit(seed, Math.floor(u * 8), Math.floor(v * 8));
  return k > density ? undefined : k < density * 0.12 ? 'mat.bough.hi' : k < density * 0.45 ? 'mat.cavemoss.base' : k < density * 0.8 ? 'mat.leaf.base' : 'mat.cavemoss.dark';
};

export const pegs = (wood: Wood, coat: Weave): Prop => p => {
  board(p, -0.8, 1.62, 0, 0.8, 1.76, 0.05, wood, 13);
  for (let i = 0; i < 4; i++) p(-0.63 + i * 0.42, 1.66, 0.05, -0.57 + i * 0.42, 1.72, 0.16, 'brass.base');
  p(-0.82, 0.72, 0.05, -0.38, 1.6, 0.16, coat.base);
  p(-0.62, 0.72, 0.16, -0.58, 1.56, 0.17, coat.dark);
  p(-0.9, 0.95, 0.05, -0.82, 1.54, 0.14, coat.hi);
  p(-0.38, 0.95, 0.05, -0.3, 1.54, 0.14, coat.hi);
  p(-0.74, 1.6, 0.05, -0.46, 1.68, 0.18, coat.hi);
  p(-0.2, 1.3, 0.05, -0.1, 1.68, 0.12, 'mat.bough.hi');
  p(-0.18, 0.92, 0.05, -0.06, 1.66, 0.09, 'mat.bough.base');
  p(0.08, 1.28, 0.05, 0.4, 1.36, 0.36, 'mat.crate.hi');
  p(0.14, 1.36, 0.05, 0.34, 1.54, 0.26, 'mat.crate.hi');
  p(0.14, 1.36, 0.26, 0.34, 1.41, 0.265, 'mat.leaf.base');
  for (const x of [-0.7, -0.5]) { p(x - 0.07, 0, 0.1, x + 0.07, 0.09, 0.4, 'mat.crate.dark'); p(x - 0.07, 0.09, 0.1, x + 0.07, 0.2, 0.24, 'mat.crate.base'); }
  p(0.56, 0, 0.06, 0.62, 1.2, 0.12, 'mat.bough.dark');
  p(0.5, 1.14, 0.06, 0.68, 1.2, 0.12, 'mat.bough.base');
};

export const lantern = (metal: PalToken, lit: PalToken = 'light.hot'): Prop => p => {
  p(-0.13, 0, -0.13, 0.13, 0.04, 0.13, metal);
  p(-0.1, 0.04, -0.1, 0.1, 0.27, 0.1, lit, true);
  p(-0.05, 0.08, -0.105, 0.05, 0.2, 0.105, 'light.core', true);
  for (const x of [-0.12, 0.12]) for (const z of [-0.12, 0.12]) p(x - 0.02, 0.04, z - 0.02, x + 0.02, 0.27, z + 0.02, metal);
  p(-0.14, 0.27, -0.14, 0.14, 0.31, 0.14, metal);
  p(-0.08, 0.31, -0.08, 0.08, 0.36, 0.08, metal);
};

export const hungLantern = (drop: number, metal: PalToken): Prop => p => {
  p(-0.015, -drop, -0.015, 0.015, 0, 0.015, 'iron.dark');
  p(-0.08, -0.04, -0.08, 0.08, 0, 0.08, metal);
  lantern(metal)(at(p, 0, -drop - 0.36, 0));
};

export const mushroom = (s: number, cap: PalToken, spot: PalToken): Prop => q => {
  const p = at(q, 0, 0, 0, s);
  p(-0.06, 0, -0.06, 0.06, 0.24, 0.06, 'bone.dim');
  p(-0.2, 0.22, -0.2, 0.2, 0.3, 0.2, cap);
  p(-0.14, 0.3, -0.14, 0.14, 0.37, 0.14, cap);
  p(-0.15, 0.205, -0.15, 0.15, 0.22, 0.15, 'light.hot', true);
  for (const [x, z] of [[-0.1, 0.05], [0.07, -0.08], [0.02, 0.1]]) p(x! - 0.03, 0.37, z! - 0.03, x! + 0.03, 0.385, z! + 0.03, spot);
};

export const mushroomSeat = (cap: Weave): Prop => p => {
  p(-0.16, 0, -0.16, 0.16, 0.4, 0.16, 'bone.faded');
  p(-0.22, 0, -0.12, 0.22, 0.12, 0.12, 'mat.loam.hi');
  p(-0.42, 0.36, -0.3, 0.42, 0.52, 0.3, cap.base);
  p(-0.3, 0.361, -0.42, 0.3, 0.519, 0.42, cap.base);
  p(-0.32, 0.52, -0.32, 0.32, 0.6, 0.32, cap.hi);
  p(-0.28, 0.34, -0.28, 0.28, 0.36, 0.28, 'light.ember', true);
  for (const [x, z] of [[-0.18, 0.12], [0.16, -0.14], [0.08, 0.2]]) p(x! - 0.06, 0.6, z! - 0.05, x! + 0.06, 0.615, z! + 0.05, 'bone.dim');
};

export const tinyHome = (wood: Wood, seed: number): Prop => p => {
  disc(at(p, 0, 0.27, 0), 0.3, 0, 0.05, wood.dark, T);
  disc(at(p, 0, 0.27, 0), 0.23, 0.05, 0.08, [wood.base, 'mat.leaf.base', 'cloth.base', 'copper.base'][seed % 4] as PalToken, T);
  p(-0.03, 0.05, 0.08, 0.0, 0.49, 0.085, wood.line);
  p(0.07, 0.24, 0.08, 0.12, 0.29, 0.12, 'brass.hi');
  for (const s of [-1, 1]) {
    p(s * 0.52 - 0.1, 0.26, 0, s * 0.52 + 0.1, 0.46, 0.04, wood.dark);
    p(s * 0.52 - 0.07, 0.29, 0.04, s * 0.52 + 0.07, 0.43, 0.045, 'light.gold', true);
    p(s * 0.52 - 0.01, 0.29, 0.045, s * 0.52 + 0.01, 0.43, 0.055, wood.dark);
    p(s * 0.52 - 0.13, 0.2, 0, s * 0.52 + 0.13, 0.26, 0.1, wood.base);
    p(s * 0.52 - 0.1, 0.26, 0.05, s * 0.52 - 0.02, 0.31, 0.1, 'mat.leaf.hi');
  }
  p(-0.38, 0.58, 0, 0.38, 0.65, 0.18, wood.hi);
  p(-0.28, 0.65, 0, 0.28, 0.71, 0.14, wood.base);
  p(0.2, 0.71, 0.02, 0.28, 0.86, 0.1, 'mat.loam.hi');
  p(-0.2, 0, 0.0, 0.2, 0.03, 0.26, 'mat.loam.hi');
  p(-0.14, 0, 0.26, 0.12, 0.02, 0.4, 'mat.loam.dark');
};

export const tinyBed = (c: Weave, wood: Wood): Prop => p => {
  p(-0.2, 0, 0, -0.16, 0.22, 0.26, wood.dark);
  p(0.24, 0, 0, 0.28, 0.14, 0.26, wood.dark);
  p(-0.16, 0.04, 0.01, 0.24, 0.1, 0.25, wood.base);
  p(-0.15, 0.1, 0.05, -0.05, 0.14, 0.21, 'bone.paper');
  p(-0.04, 0.1, 0.005, 0.24, 0.135, 0.255, c.base);
  p(-0.04, 0.1, 0.0, 0.02, 0.145, 0.26, c.hi);
};

export const rootVine = (h: number, seed: number, leaf?: Weave): Prop => p => {
  let x = 0;
  const n = Math.round(h / 0.25);
  for (let j = 0; j < n; j++) {
    const nx = Math.max(-0.3, Math.min(0.3, x + (unit(seed, j) - 0.5) * 0.24)), w = 0.07 + 0.11 * (j / n);
    p(Math.min(x, nx) - w, j * 0.25, 0, Math.max(x, nx) + w, (j + 1) * 0.25, 0.06 + w, j % 3 === 1 ? 'mat.rootbark.hi' : 'mat.rootbark.base');
    p(nx - w * 0.4, j * 0.25, 0.06 + w, nx + w * 0.3, j * 0.25 + 0.25, 0.09 + w, 'mat.rootbark.hi');
    if (unit(seed, j, 3) > 0.6) p(nx + w, j * 0.25 + 0.06, 0, nx + w + 0.22, j * 0.25 + 0.14, 0.06, 'mat.rootbark.base');
    if (leaf && unit(seed, j, 8) > 0.45) {
      const s = unit(seed, j, 9) > 0.5 ? 1 : -1;
      p(nx + s * w, j * 0.25 + 0.08, 0.05, nx + s * (w + 0.16), j * 0.25 + 0.2, 0.12, j % 2 ? leaf.base : leaf.hi);
    }
    x = nx;
  }
};

export const quilt = (w: number, h: number, patch: readonly Weave[], seed: number): Prop => p => {
  const n = Math.round(w / 0.3), m = Math.round(h / 0.3), a = w / n, b = h / m;
  p(-w / 2 - 0.12, h, 0.02, w / 2 + 0.12, h + 0.06, 0.08, 'mat.crate.base');
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const c = patch[Math.floor(unit(seed, i, j) * patch.length)]!, x = -w / 2 + i * a, y = j * b;
    p(x, y, 0.02, x + a, y + b, 0.05, (i + j) % 2 ? c.base : c.dark);
    const k = Math.floor(unit(seed, i, j, 2) * 3);
    if (k === 0) p(x + a * 0.28, y + b * 0.28, 0.05, x + a * 0.72, y + b * 0.72, 0.056, c.thread);
    else if (k === 1) for (const s of [0.18, 0.58]) p(x, y + b * s, 0.05, x + a, y + b * (s + 0.2), 0.055, c.hi);
    else { p(x, y, 0.05, x + a / 2, y + b / 2, 0.055, c.hi); p(x + a / 2, y + b / 2, 0.05, x + a, y + b, 0.055, c.hi); }
  }
};

export const bunting = (w: number, patch: readonly Weave[], seed: number): Prop => p => {
  const n = Math.round(w / 0.3);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * w / n, t = (i + 0.5) / n, y = -0.32 * 4 * t * (1 - t), c = patch[(i + seed) % patch.length]!;
    p(x - w / n / 2, y - 0.015, 0.05, x + w / n / 2, y + 0.015, 0.07, 'bone.dim');
    for (let j = 0; j < 4; j++) p(x - 0.11 + j * 0.028, y - 0.07 * (j + 1), 0.055, x + 0.11 - j * 0.028, y - 0.07 * j, 0.075, j === 1 ? c.hi : c.base);
  }
};

export const fairyLights = (w: number, sag = 0.3): Prop => p => {
  const n = Math.round(w / 0.36);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = -w / 2 + t * w, y = -sag * 4 * t * (1 - t);
    p(x - w / n / 2, y, 0.03, x + w / n / 2, y + 0.02, 0.05, 'mat.crate.outline');
    p(x - 0.03, y - 0.09, 0.02, x + 0.03, y - 0.02, 0.08, i % 3 === 1 ? 'light.core' : 'light.hot', true);
  }
};

export const paperStar = (drop: number, tok: PalToken, lit = false): Prop => p => {
  p(-0.008, -drop, -0.008, 0.008, 0, 0.008, 'bone.faded');
  const s = at(p, 0, -drop - 0.36, 0);
  art(s, ['...a...', '...a...', 'aaaaaaa', '.aaaaa.', '..aaa..', '.aa.aa.', '.a...a.'], { a: tok }, 0.052, -0.025, 0.025, lit);
};

export const paperMoon = (drop: number): Prop => p => {
  p(-0.008, -drop, -0.008, 0.008, 0, 0.008, 'bone.faded');
  art(at(p, 0, -drop - 0.9, 0), ['...aaaa..', '..aaa....', '.aaa.....', 'aaa......', 'aaa......', 'aaa......', 'aaaa.....', '.aaaa...a', '..aaaaaa.', '....aaa..'], { a: 'light.core' }, 0.09, -0.05, 0.05, true);
};

export const cushion = (c: Weave, s = 1): Prop => q => {
  const p = at(q, 0, 0, 0, s);
  p(-0.34, 0.03, -0.26, 0.34, 0.17, 0.26, c.base);
  p(-0.26, 0.029, -0.34, 0.26, 0.169, 0.34, c.base);
  p(-0.28, 0.17, -0.22, 0.28, 0.21, 0.22, c.hi);
  p(-0.04, 0.21, -0.04, 0.04, 0.222, 0.04, c.thread);
};

export const table = (w: number, wood: Wood, load: Prop, cloth?: Weave): Prop => p => {
  for (const s of [-1, 1]) for (const z of [0.1, 0.62]) p(s * (w / 2 - 0.1) - 0.05, 0, z - 0.05, s * (w / 2 - 0.1) + 0.05, 0.7, z + 0.05, wood.dark);
  board(p, -w / 2, 0.7, 0.01, w / 2, 0.79, 0.72, wood, 17);
  if (cloth) {
    p(-w / 4, 0.79, 0.0, w / 4, 0.8, 0.73, cloth.base);
    p(-w / 4, 0.5, 0.72, w / 4, 0.79, 0.735, cloth.base);
    p(-w / 4, 0.5, 0.735, w / 4, 0.54, 0.74, cloth.thread);
  }
  load(at(p, 0, 0.8, 0.36));
};

export const stove: Prop = p => {
  p(-0.52, 0.08, 0.02, 0.52, 0.82, 0.7, 'iron.dark');
  for (const x of [-0.44, 0.44]) for (const z of [0.1, 0.62]) p(x - 0.05, 0, z - 0.05, x + 0.05, 0.08, z + 0.05, 'ink.ash');
  p(-0.56, 0.82, 0, 0.56, 0.88, 0.74, 'iron.base');
  p(-0.36, 0.24, 0.7, 0.2, 0.62, 0.72, 'ink.ash');
  p(-0.3, 0.3, 0.72, 0.14, 0.56, 0.725, 'light.dusk', true);
  p(-0.26, 0.32, 0.725, 0.1, 0.44, 0.73, 'light.ember', true);
  for (let i = 0; i < 3; i++) p(-0.22 + i * 0.14, 0.28, 0.73, -0.19 + i * 0.14, 0.58, 0.745, 'iron.dark');
  p(0.28, 0.3, 0.7, 0.42, 0.6, 0.72, 'brass.dark');
  p(-0.12, 0.88, 0.12, 0.12, 3.2, 0.34, 'iron.dark');
  p(-0.15, 1.6, 0.09, 0.15, 1.68, 0.37, 'iron.base');
  p(0.16, 0.88, 0.2, 0.5, 1.12, 0.54, 'copper.base');
  p(0.14, 1.12, 0.18, 0.52, 1.16, 0.56, 'copper.hi');
  p(-0.48, 0.88, 0.3, -0.2, 1.06, 0.58, 'mat.wetbrick.base');
  p(-0.42, 1.06, 0.36, -0.26, 1.1, 0.52, 'mat.wetbrick.hi');
};

export const potRack = (w: number, wood: Wood): Prop => p => {
  board(p, -w / 2, 0.5, 0, w / 2, 0.58, 0.1, wood, 19);
  const n = Math.floor(w / 0.42);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * w / n, m = i % 3;
    p(x - 0.012, 0.4, 0.06, x + 0.012, 0.52, 0.08, 'iron.dark');
    if (m === 0) { p(x - 0.15, 0.1, 0.02, x + 0.15, 0.36, 0.08, 'copper.base'); p(x - 0.1, 0.14, 0.08, x + 0.1, 0.32, 0.085, 'copper.dark'); p(x - 0.025, 0.34, 0.04, x + 0.025, 0.46, 0.07, 'copper.hi'); }
    else if (m === 1) { p(x - 0.02, 0, 0.04, x + 0.02, 0.42, 0.07, 'mat.bough.hi'); p(x - 0.06, -0.08, 0.03, x + 0.06, 0.04, 0.08, 'mat.bough.base'); }
    else for (let k = 0; k < 4; k++) p(x - 0.06 + (k % 2) * 0.05, 0.32 - k * 0.09, 0.03, x + 0.03 + (k % 2) * 0.05, 0.42 - k * 0.09, 0.12, k % 2 ? 'bone.dim' : 'bone.faded');
  }
};

export const pack = (c: Weave): Prop => p => {
  p(-0.27, 0, -0.18, 0.27, 0.58, 0.18, c.base);
  p(-0.24, 0.58, -0.15, 0.24, 0.66, 0.15, c.dark);
  p(-0.28, 0.4, 0.1, 0.28, 0.62, 0.2, c.hi);
  p(-0.18, 0.08, 0.18, 0.18, 0.32, 0.25, c.dark);
  for (const x of [-0.12, 0.12]) { p(x - 0.03, 0.3, 0.2, x + 0.03, 0.62, 0.215, 'mat.crate.dark'); p(x - 0.035, 0.34, 0.215, x + 0.035, 0.41, 0.23, 'brass.hi'); }
  p(-0.36, 0.66, -0.11, 0.36, 0.86, 0.1, 'mat.bough.base');
  for (const x of [-0.2, 0.2]) p(x - 0.03, 0.655, -0.12, x + 0.03, 0.87, 0.11, 'mat.crate.dark');
  p(-0.365, 0.72, -0.05, -0.36, 0.8, 0.04, 'mat.bough.hi');
};

export const loaf: Prop = p => {
  p(-0.24, 0, -0.14, 0.24, 0.03, 0.14, 'mat.crate.hi');
  p(-0.17, 0.03, -0.08, 0.12, 0.14, 0.08, 'mat.bough.base');
  for (let i = 0; i < 3; i++) p(-0.13 + i * 0.09, 0.14, -0.05, -0.1 + i * 0.09, 0.15, 0.05, 'bone.dim');
  p(0.14, 0.03, -0.07, 0.17, 0.13, 0.07, 'bone.paper');
};

export const mended = (tok: PalToken, hi: PalToken, s = 1): Prop => q => {
  const p = at(q, 0, 0, 0, s);
  p(-0.09, 0, -0.09, 0.09, 0.05, 0.09, tok);
  p(-0.17, 0.05, -0.17, 0.17, 0.26, 0.17, tok);
  p(-0.11, 0.26, -0.11, 0.11, 0.34, 0.11, hi);
  p(-0.14, 0.34, -0.14, 0.14, 0.38, 0.14, tok);
  p(-0.06, 0.05, 0.17, -0.035, 0.15, 0.175, 'light.gold');
  p(-0.06, 0.13, 0.17, 0.06, 0.155, 0.175, 'light.gold');
  p(0.04, 0.14, 0.17, 0.065, 0.26, 0.175, 'light.gold');
};

export const toolWall = (wood: Wood): Prop => p => {
  board(p, -0.8, 0, 0, 0.8, 0.9, 0.04, wood, 23);
  p(-0.6, 0.16, 0.04, -0.54, 0.7, 0.09, 'mat.bough.hi'); p(-0.7, 0.62, 0.04, -0.44, 0.76, 0.12, 'iron.base');
  p(-0.26, 0.1, 0.04, -0.2, 0.42, 0.09, 'mat.bough.hi'); p(-0.3, 0.42, 0.04, -0.16, 0.78, 0.06, 'iron.hi');
  disc(at(p, 0.12, 0.52, 0), 0.17, 0.04, 0.1, 'bone.paper', T, 0.09);
  p(0.36, 0.2, 0.04, 0.4, 0.76, 0.07, 'iron.hi'); p(0.5, 0.2, 0.04, 0.54, 0.7, 0.07, 'brass.hi'); p(0.62, 0.3, 0.04, 0.68, 0.76, 0.07, 'mat.bough.base');
};

export const barrel = (wood: Wood): Prop => p => {
  p(-0.22, 0, -0.3, 0.22, 0.82, 0.3, wood.base);
  p(-0.3, 0.001, -0.22, 0.3, 0.819, 0.22, wood.hi);
  p(-0.27, 0.18, -0.34, 0.27, 0.64, 0.34, wood.base);
  p(-0.34, 0.181, -0.27, 0.34, 0.639, 0.27, wood.dark);
  for (const y of [0.16, 0.58]) { p(-0.28, y, -0.35, 0.28, y + 0.07, 0.35, 'iron.dark'); p(-0.35, y + 0.001, -0.28, 0.35, y + 0.069, 0.28, 'iron.dark'); }
  p(-0.2, 0.82, -0.2, 0.2, 0.83, 0.2, wood.dark);
};

export const sack: Prop = p => {
  p(-0.26, 0, -0.22, 0.26, 0.4, 0.22, 'bone.faded');
  p(-0.2, 0.4, -0.16, 0.2, 0.52, 0.16, 'bone.dim');
  p(-0.09, 0.52, -0.08, 0.09, 0.62, 0.08, 'bone.faded');
  p(-0.1, 0.51, -0.09, 0.1, 0.55, 0.09, 'mat.crate.dark');
};

export const toyBoat = (sail: PalToken): Prop => p => {
  p(-0.24, 0.05, -0.08, 0.24, 0.14, 0.08, 'mat.crate.base');
  p(-0.17, 0, -0.05, 0.17, 0.05, 0.05, 'mat.crate.dark');
  p(-0.015, 0.14, -0.015, 0.015, 0.62, 0.015, 'mat.bough.hi');
  for (let i = 0; i < 6; i++) p(0.02, 0.2 + i * 0.06, -0.01, 0.24 - i * 0.035, 0.26 + i * 0.06, 0.01, sail);
};

export const kite = (c: Weave): Prop => p => {
  for (let j = 0; j < 12; j++) {
    const h = j < 7 ? j / 7 : (12 - j) / 5, w = Math.max(0.05, 0.42 * h);
    p(-w, j * 0.09, 0.02, 0, (j + 1) * 0.09, 0.05, j < 7 ? c.base : c.hi);
    p(0, j * 0.09, 0.02, w, (j + 1) * 0.09, 0.05, j < 7 ? c.hi : c.base);
  }
  for (let i = 0; i < 5; i++) p(Math.sin(i * 1.4) * 0.12 - 0.05, -0.16 - i * 0.14, 0.02, Math.sin(i * 1.4) * 0.12 + 0.05, -0.1 - i * 0.14, 0.05, i % 2 ? c.thread : c.hi);
};

export const washing = (w: number, patch: readonly Weave[]): Prop => p => {
  p(-w / 2, 0, 0.2, w / 2, 0.02, 0.22, 'bone.dim');
  let x = -w / 2 + 0.12;
  for (let i = 0; x < w / 2 - 0.3; i++) {
    const c = patch[i % patch.length]!, k = 0.3 + 0.2 * unit(i, 4), h = 0.45 + 0.4 * unit(i, 6);
    p(x, -h, 0.18, x + k, 0.03, 0.24, i % 2 ? c.hi : c.base);
    p(x, -h + 0.06, 0.24, x + k, -h + 0.12, 0.245, c.thread);
    x += k + 0.1;
  }
};

export const basin = (wood: Wood): Prop => p => {
  p(-0.46, 0.02, -0.3, 0.46, 0.46, 0.3, wood.base);
  p(-0.38, 0.021, -0.38, 0.38, 0.459, 0.38, wood.hi);
  p(-0.48, 0.12, -0.32, 0.48, 0.18, 0.32, 'copper.dark');
  p(-0.4, 0.121, -0.4, 0.4, 0.179, 0.4, 'copper.dark');
  p(-0.36, 0.46, -0.28, 0.36, 0.47, 0.28, 'el.water.surface');
  for (const [x, z, r] of [[-0.2, -0.1, 0.09], [-0.06, 0.06, 0.07], [0.12, -0.12, 0.06]]) p(x! - r!, 0.47, z! - r!, x! + r!, 0.47 + r!, z! + r!, 'bone.paper');
};

export const starMap = (wood: Wood): Prop => frame(1.7, 1.2, wood, p => {
  p(-0.78, 0, 0, 0.78, 1.04, 0.02, 'cloth.cuff');
  const s: [number, number][] = [[-0.6, 0.2], [-0.42, 0.5], [-0.2, 0.62], [0.02, 0.5], [0.22, 0.74], [0.46, 0.66], [0.6, 0.34], [0.3, 0.26], [-0.1, 0.18]];
  for (let i = 1; i < s.length; i++) {
    const [a, b] = [s[i - 1]!, s[i]!];
    for (let k = 1; k < 8; k++) { const x = a[0] + (b[0] - a[0]) * k / 8, y = a[1] + (b[1] - a[1]) * k / 8; p(x - 0.008, y - 0.008, 0.02, x + 0.008, y + 0.008, 0.024, 'cloth.hi'); }
  }
  for (const [x, y] of s) p(x - 0.03, y - 0.03, 0.02, x + 0.03, y + 0.03, 0.03, 'light.core');
});

export const clock = (wood: Wood): Prop => p => {
  const c = at(p, 0, 0.36, 0);
  disc(c, 0.36, 0, 0.1, wood.dark);
  disc(c, 0.28, 0.1, 0.12, 'bone.paper');
  for (const [x, y] of [[0, 0.22], [0.22, 0], [0, -0.22], [-0.22, 0]]) c(x! - 0.02, y! - 0.02, 0.12, x! + 0.02, y! + 0.02, 0.125, wood.line);
  c(-0.012, 0, 0.12, 0.012, 0.2, 0.13, wood.line);
  for (let i = 0; i < 4; i++) c(-0.02 - i * 0.035, 0.0 + i * 0.03, 0.12, 0.015 - i * 0.035, 0.04 + i * 0.03, 0.13, wood.line);
};

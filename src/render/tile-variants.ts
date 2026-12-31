import { MAT, MATERIALS } from '../content/materials';
import { pal, palCss, type PalToken } from '../content/palette';
import { ATLAS_COLS, TILE_PX } from '../content/tiles';
import { SWATCH_PX, SWATCHES, SWATCHES_PER_TILE } from '../content/landmark-trims';
import { ASHEN, FRAME_STONE, hash as mix, OUTER, outerSource, outerTile, TILE_FRAME0, TILE_SWATCH0, variantTile, VARIED, type Variant } from '../content/tile-variants';

const T = TILE_PX;
const IVIED: ReadonlySet<string> = new Set(['log', 'rootbark', 'oldbark', 'bough']);
type C = [number, number, number];
const rgb = (t: PalToken): C => { const h = pal(t); return [h >> 16 & 255, h >> 8 & 255, h & 255]; };
const lum = (c: C) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
const blend = (a: C, b: C, k: number): C => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * k) as C;
const at = (x: number, y: number) => ((x % T) + T) % T + T * (((y % T) + T) % T);

export function paintTileVariants(canvas: HTMLCanvasElement) {
  const g = canvas.getContext('2d')!;
  const src = g.getImageData(MAT.frame % ATLAS_COLS * T, Math.floor(MAT.frame / ATLAS_COLS) * T, T, T).data;
  FRAME_STONE.forEach((key, floor) => {
    if (!key) return;
    const from = MATERIALS[MAT.frame].ramp.map(rgb).map(lum), tile = TILE_FRAME0 + floor, img = g.createImageData(T, T);
    const to = (['outline', 'dark', 'base', 'hi'] as const).map((k, i) => rgb(key === 'limestone' ? (i ? `limestone.${k}` : 'ink.ash') as PalToken : `mat.${key}.${k}` as PalToken));
    for (let i = 0; i < T * T; i++) {
      const l = lum([src[i * 4], src[i * 4 + 1], src[i * 4 + 2]]);
      let n = 0;
      while (n < 2 && l > from[n + 1]) n++;
      img.data.set([...blend(to[n], to[n + 1], Math.max(0, Math.min(1, (l - from[n]) / (from[n + 1] - from[n])))), 255], i * 4);
    }
    g.putImageData(img, tile % ATLAS_COLS * T, Math.floor(tile / ATLAS_COLS) * T);
  });
  SWATCHES.forEach((token, i) => {
    const tile = TILE_SWATCH0 + Math.floor(i / SWATCHES_PER_TILE), n = i % SWATCHES_PER_TILE, per = T / SWATCH_PX;
    g.fillStyle = palCss(token);
    g.fillRect(tile % ATLAS_COLS * T + n % per * SWATCH_PX, Math.floor(tile / ATLAS_COLS) * T + Math.floor(n / per) * SWATCH_PX, SWATCH_PX, SWATCH_PX);
  });
  const jobs = [
    ...VARIED.map((key, row) => ({ key: key as string, row, id: MAT[key] as number, look: MAT[key] as number, tile: (v: Variant) => variantTile(MAT[key], v) })),
    ...OUTER.map((key, i) => ({ key: key as string, row: VARIED.length + i, id: outerSource(key), look: key === 'logtop' ? MAT.log : MAT[key], tile: (v: Variant) => outerTile(key, v) })),
  ];
  jobs.forEach(({ key, row, id, look, tile: tileOf }) => {
    const ramp = MATERIALS[look].ramp.map(rgb) as [C, C, C, C];
    const data = g.getImageData(id % ATLAS_COLS * T, Math.floor(id / ATLAS_COLS) * T, T, T).data;
    const base: C[] = Array.from({ length: T * T }, (_, i) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]);
    const cut = (lum(ramp[0]) + lum(ramp[1])) / 2, joint = base.map(c => lum(c) < cut);
    const part = new Int16Array(T * T).fill(-1), parts: number[][] = [];
    for (let i = 0; i < T * T; i++) if (!joint[i] && part[i] < 0) {
      const list = [i]; part[i] = parts.length;
      for (const q of list) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = at(q % T + dx, Math.floor(q / T) + dy);
        if (!joint[n] && part[n] < 0) { part[n] = parts.length; list.push(n); }
      }
      parts.push(list);
    }
    const grow = (key === 'diamond' ? ['mat.palestone.dark', 'mat.palestone.base', 'mat.palestone.hi'] : key === 'ice' ? ['el.water.surface', 'el.water.foam', 'ore.tin.hi'] : key === 'moss' ? ['mat.moss.dark', 'mat.moss.base', 'mat.moss.hi'] : ASHEN.has(key) ? ['mat.stone.outline', 'mat.stone.dark', 'mat.stone.base'] : ['mat.cavemoss.base', 'mat.cavemoss.hi', 'mat.moss.hi']).map(t => rgb(t as PalToken));
    const roll = (n: number, s: number) => mix(n, row, 5, s);
    const put = (kind: Variant, px: C[]) => {
      const tile = tileOf(kind), img = g.createImageData(T, T);
      px.forEach((c, i) => img.data.set([Math.round(c[0]), Math.round(c[1]), Math.round(c[2]), 255], i * 4));
      g.putImageData(img, tile % ATLAS_COLS * T, Math.floor(tile / ATLAS_COLS) * T);
    };

    const alt = [...base];
    parts.forEach((list, n) => {
      const r = roll(n, 1);
      if (list.length > 90 || r > 0.62) return;
      for (const i of list) alt[i] = blend(alt[i], r < 0.36 ? ramp[1] : ramp[3], r < 0.36 ? 0.55 : 0.42);
    });
    if (parts.every(l => l.length > 90 || l.length < 4)) for (let n = 0; n < 4; n++) {
      const cx = roll(n, 2) * T, cy = roll(n, 3) * T;
      for (let y = -2; y <= 2; y++) for (let x = -4; x <= 4; x++) if (x * x / 16 + y * y / 4 <= 1) { const i = at(Math.round(cx) + x, Math.round(cy) + y); alt[i] = blend(alt[i], ramp[n % 2 ? 1 : 3], 0.32); }
    }
    if (key === 'logtop') for (let i = 0; i < T * T; i++) {
      const x = i % T, y = Math.floor(i / T), edge = Math.min(x, y, T - 1 - x, T - 1 - y);
      if (edge < 2) alt[i] = blend(ramp[2], ramp[mix(x >> 1, y >> 1, row, 41) < 0.4 ? 1 : 3], 0.35);
    }
    put('alt', alt);

    const worn = [...alt];
    const holes = parts.map((l, n) => ({ l, r: roll(n, 7) })).filter(q => q.l.length >= 6 && q.l.length <= 60).sort((a, b) => a.r - b.r).slice(0, 2);
    for (const { l } of holes) for (const i of l) {
      const up = joint[at(i % T, Math.floor(i / T) - 1)], down = joint[at(i % T, Math.floor(i / T) + 1)];
      worn[i] = down ? ramp[2] : up ? ramp[0] : blend(ramp[0], ramp[1], 0.45);
    }
    let x = 2 + Math.floor(roll(0, 11) * 5), y = 1;
    for (let k = 0; k < 13; k++) {
      worn[at(x, y)] = ramp[0];
      worn[at(x + 1, y)] = blend(worn[at(x + 1, y)], ramp[3], 0.6);
      if (roll(k, 12) < 0.72) y++;
      if (roll(k, 13) < 0.7) x++;
    }
    put('worn', worn);

    const cover = (mask: (x: number, y: number) => boolean) => {
      const out = [...alt];
      for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
        if (mask(i, j)) out[at(i, j)] = !mask(i, j - 1) || (mix(i >> 1, j >> 1, row, 21) < 0.16) ? grow[2] : !mask(i, j + 1) || !mask(i + 1, j) ? grow[0] : grow[1];
        else if (mask(i, j - 1)) out[at(i, j)] = ramp[0];
      }
      return out;
    };
    const mats = [[3, 4, 3.6, 2.2], [11, 10, 4.4, 2.6]];
    put('growth', cover((i, j) => mats.some(([cx, cy, w, h]) => {
      const dx = Math.abs(((i - cx) % T + T + T / 2) % T - T / 2), dy = Math.abs(((j - cy) % T + T + T / 2) % T - T / 2);
      return (dx / w) ** 2 + (dy / h) ** 2 < 0.78 + 0.5 * mix(i & 15, 3, row, 8);
    })));
    if (IVIED.has(key)) {
      const ivy = [...alt], tones = (['mat.cavemoss.base', 'mat.leaf.dark', 'mat.leaf.base', 'mat.leaf.hi'] as const).map(t => rgb(t));
      for (let n = 0; n < 17; n++) {
        const cx = Math.floor((n % 4 + roll(n, 51)) * 4), cy = Math.floor((Math.floor(n / 4) + roll(n, 52)) * 4), tone = 1 + n % 2;
        for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (Math.abs(x) + Math.abs(y) <= 2) ivy[at(cx + x, cy + y)] = tones[y === 2 || x + y > 1 ? tone - 1 : y < 0 && x < 1 ? tone + 1 : tone];
      }
      put('growth', ivy);
    }
    const drop = Array.from({ length: T }, (_, i) => 2 + Math.round(1.4 * Math.sin(i / T * Math.PI * 4 + row)) + Math.floor(mix(i >> 1, 1, row, 31) * 4));
    put('climb', cover((i, j) => j <= T && T - 1 - j < drop[(i + 5 + T) % T] - 1));
    put('fringe', cover((i, j) => j >= 0 && j < drop[(i + T) % T]));
  });
}

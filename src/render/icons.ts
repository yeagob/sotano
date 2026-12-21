// Item icons: each item's pixel art (from its definition) drawn on a canvas, with a dark
// outline so it reads on any background. Used on pedestals, in the pickup banner, the hold-up
// animation and the inventory window. Cached per item and scale.

import * as THREE from 'three';
import type { HudIcon } from '../content/hud-icons';
import { palCss, PALETTE, PATHS, type PalToken } from '../content/palette';
import { DETAILED_ITEM_ICON_SIZE, LEGACY_ITEM_ICON_SIZE, type ItemIcon } from '../items/types';

/** Anything drawn with an item icon: an item, or a part (content/parts.ts). */
export interface IconSource { id: string; icon: ItemIcon }

const cache = new Map<string, HTMLCanvasElement>();

const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');

/** Footprint before any client-specific CSS or world scale, including the outline in legacy units. */
export const iconDisplaySize = (scale: number): number => (LEGACY_ITEM_ICON_SIZE + 2) * scale;

function detailed(def: IconSource): boolean {
  return def.icon.rows.length === DETAILED_ITEM_ICON_SIZE;
}

function cacheKey(def: IconSource, scale: number): string {
  return detailed(def) ? `${def.id}@48` : `${def.id}@${scale}`;
}

/** 48-pixel art stays native at all scales; consumers preserve their logical display footprint. */
function detailedIconCanvas(icon: ItemIcon): HTMLCanvasElement {
  const size = DETAILED_ITEM_ICON_SIZE;
  const border = size / LEGACY_ITEM_ICON_SIZE;
  const width = size + border * 2;
  const c = document.createElement('canvas');
  c.width = c.height = width;
  const g = c.getContext('2d')!;
  const distances = new Uint8Array(width * width);
  distances.fill(border + 1);
  // Two sweeps give the exact Manhattan distance to the silhouette, including interior holes.
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    if (icon.rows[y][x] !== '.') distances[(y + border) * width + x + border] = 0;
  }
  for (let y = 0; y < width; y++) for (let x = 0; x < width; x++) {
    const i = y * width + x;
    distances[i] = Math.min(distances[i], x ? distances[i - 1] + 1 : 255, y ? distances[i - width] + 1 : 255);
  }
  for (let y = width - 1; y >= 0; y--) for (let x = width - 1; x >= 0; x--) {
    const i = y * width + x;
    distances[i] = Math.min(distances[i], x + 1 < width ? distances[i + 1] + 1 : 255, y + 1 < width ? distances[i + width] + 1 : 255);
  }
  const colours = Object.fromEntries(Object.entries(icon.palette).map(([key, colour]) => [key, hex(colour)]));
  const outline = palCss('ink.line');
  for (let y = 0; y < width; y++) for (let x = 0; x < width; x++) {
    const distance = distances[y * width + x];
    if (distance > border) continue;
    // At 48 the highlights are part of the authored artwork rather than generated per pixel.
    g.fillStyle = distance === 0 ? colours[icon.rows[y - border][x - border]] : outline;
    g.fillRect(x, y, 1, 1);
  }
  return c;
}

/** Legacy art is still rendered exactly at scale, including the original bevel. */
export function iconCanvas(def: IconSource, scale = 4): HTMLCanvasElement {
  const key = cacheKey(def, scale);
  const hit = cache.get(key);
  if (hit) return hit;
  if (detailed(def)) {
    const c = detailedIconCanvas(def.icon);
    cache.set(key, c);
    return c;
  }
  const rows = def.icon.rows, N = LEGACY_ITEM_ICON_SIZE;
  const c = document.createElement('canvas');
  c.width = c.height = iconDisplaySize(scale);
  const g = c.getContext('2d')!;
  const solid = (x: number, y: number) => y >= 0 && y < N && x >= 0 && x < N && rows[y][x] !== '.';
  // outline: any empty pixel next to a filled one
  g.fillStyle = palCss('ink.line');
  for (let y = -1; y <= N; y++) for (let x = -1; x <= N; x++) {
    if (solid(x, y)) continue;
    if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) g.fillRect((x + 1) * scale, (y + 1) * scale, scale, scale);
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const ch = rows[y][x];
    if (ch === '.') continue;
    g.fillStyle = hex(def.icon.palette[ch]);
    g.fillRect((x + 1) * scale, (y + 1) * scale, scale, scale);
    // a 1-pixel highlight on the top edge of each filled run gives the art some depth
    if (!solid(x, y - 1) && scale >= 3) {
      g.fillStyle = 'rgba(255,255,255,0.25)';
      g.fillRect((x + 1) * scale, (y + 1) * scale, scale, Math.max(1, scale >> 2));
    }
  }
  cache.set(key, c);
  return c;
}

// Bounded by the catalogue: legacy caches per scale, detailed art shares one entry across scales.
const urls = new Map<string, string>();

/** The icon as a data URL, cached per item and scale. Encoding the PNG is the expensive part: the HUD's item strip
 *  asks for one per held item on every pickup and floor entry, so without this cache the cost grew with the items held
 *  (issue #520). */
export function iconDataUrl(def: IconSource, scale = 4): string {
  const key = cacheKey(def, scale);
  let url = urls.get(key);
  if (url === undefined) { url = iconCanvas(def, scale).toDataURL(); urls.set(key, url); }
  return url;
}

/** A HUD glyph (src/content/hud-icons.ts) as a data URL, one canvas pixel per glyph pixel. */
export function hudIconUrl(icon: HudIcon): string {
  const h = icon.rows.length, w = icon.rows[0].length;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  icon.rows.forEach((r, y) => [...r].forEach((ch, x) => {
    const tok = icon.palette[ch];
    if (!tok) return;
    g.fillStyle = palCss(tok); g.fillRect(x, y, 1, 1);
  }));
  return c.toDataURL();
}

/**
 * The UI tokens of docs/art/DECISIONS.md §3.10, written as CSS variables on :root, plus every
 * palette token as `--pal-<token>` and the HUD glyphs as `--ico-*`. Run once at boot; the
 * stylesheet in index.html reads only these (no hex there).
 */
export function applyPaletteCss(icons: Record<string, HudIcon>) {
  const s = document.documentElement.style;
  for (const t of Object.keys(PALETTE) as PalToken[]) s.setProperty(`--pal-${t.replace(/\./g, '-')}`, palCss(t));
  const ui: Record<string, PalToken> = {
    'ui-text': 'bone.paper', 'ui-text-2': 'bone.dim', 'ui-faded': 'bone.faded', 'ui-panel': 'ink.panel', 'ui-line': 'ink.void',
    'ui-bevel-hi': 'ink.bevel', 'ui-heart': 'life.heart', 'ui-gold': 'light.gold', 'ui-up': 'light.gold', 'ui-down': 'cold.body',
    'ui-threat': 'cold.body', 'ui-night': 'ui.night',
  };
  for (const [k, t] of Object.entries(ui)) s.setProperty(`--${k}`, palCss(t));
  for (const p of PATHS) s.setProperty(`--path-${p}`, palCss(`path.${p}.base` as PalToken));
  for (const [k, icon] of Object.entries(icons)) s.setProperty(`--ico-${k}`, `url("${hudIconUrl(icon)}")`);
}

const texCache = new Map<string, THREE.CanvasTexture>();

export function iconTexture(def: IconSource): THREE.CanvasTexture {
  const key = cacheKey(def, 4);
  let t = texCache.get(key);
  if (!t) {
    t = new THREE.CanvasTexture(iconCanvas(def, 4));
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    t.colorSpace = THREE.SRGBColorSpace;
    texCache.set(key, t);
  }
  return t;
}

/** Soft round glow sprite texture (shared). */
let glow: THREE.CanvasTexture | null = null;
export function glowTexture(): THREE.CanvasTexture {
  if (glow) return glow;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,0.9)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.35)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  glow = new THREE.CanvasTexture(c);
  return glow;
}

/** "★★★☆" style quality string. */
export function qualityStars(q: number) { return '★'.repeat(q) + '☆'.repeat(4 - q); }

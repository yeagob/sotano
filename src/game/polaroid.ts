import { clampLevel } from '../content/tables/roots-mastery';
import type { MetaStore } from './meta';

export const POLAROID_ITEM = 'instant-camera';
export const POLAROID_AT = 7;
export const MAX_PHOTOS = 24;
export const BOARD_COLS = 6;
export const BOARD_ROWS = 4;
export const PHOTO_PX = 640;
export const PHOTO_QUALITY = 0.88;
// Bound the complete data URL, not just JPEG bytes. A new 24-shot album is <= 4.13 MiB of
// photo data even counted at two bytes per character, leaving room for JSON and other save keys.
export const PHOTO_CAPTURE_MAX_CHARS = 88 * 1024;
export const PHOTO_ASPECT = 1;
export const PHOTOS_VERSION = 1;
export const PHOTOS_KEY = 'the-roots.photos';

export interface Photo {
  readonly id: string;
  readonly slot: number;
  readonly floor: number;
  readonly at: number;
  readonly src: string;
}

export interface PhotoCache {
  readonly v: 1;
  readonly photos: readonly Photo[];
}

export type PhotoReason = 'toll' | 'key';

export function emptyCache(): PhotoCache {
  return { v: PHOTOS_VERSION, photos: [] };
}

export function polaroidGranted(level: number): boolean {
  return clampLevel(level) >= POLAROID_AT;
}

export function slotOrder(cols = BOARD_COLS, rows = BOARD_ROWS): number[] {
  const columns: number[] = [];
  for (let i = 0; i < Math.ceil(cols / 2); i++) {
    columns.push(i);
    if (cols - 1 - i !== i) columns.push(cols - 1 - i);
  }
  const out: number[] = [];
  for (const c of columns) for (let r = 0; r < rows; r++) out.push(r * cols + c);
  return out;
}

export const SLOT_ORDER: readonly number[] = slotOrder();

export function slotCell(slot: number): { col: number; row: number } {
  return { col: slot % BOARD_COLS, row: Math.floor(slot / BOARD_COLS) };
}

export function panelFull(cache: PhotoCache): boolean {
  return cache.photos.length >= MAX_PHOTOS;
}

export function freeSlot(cache: PhotoCache): number | null {
  const used = new Set(cache.photos.map(p => p.slot));
  return SLOT_ORDER.find(s => !used.has(s)) ?? null;
}

export function addPhoto(cache: PhotoCache, photo: { id: string; floor: number; at: number; src: string }): { cache: PhotoCache; slot: number | null } {
  const slot = panelFull(cache) ? null : freeSlot(cache);
  if (slot === null || cache.photos.some(p => p.id === photo.id)) return { cache, slot: null };
  return { cache: { v: PHOTOS_VERSION, photos: [...cache.photos, { ...photo, slot }] }, slot };
}

export function removePhoto(cache: PhotoCache, id: string): PhotoCache {
  return cache.photos.some(p => p.id === id) ? { v: PHOTOS_VERSION, photos: cache.photos.filter(p => p.id !== id) } : cache;
}

export function photosBySlot(cache: PhotoCache): (Photo | null)[] {
  const out: (Photo | null)[] = Array.from({ length: BOARD_COLS * BOARD_ROWS }, () => null);
  for (const p of cache.photos) out[p.slot] = p;
  return out;
}

export function photosInOrder(cache: PhotoCache): Photo[] {
  return [...cache.photos].sort((a, b) => a.slot - b.slot);
}

export interface PhotoRule {
  readonly floor: number;
  readonly held: boolean;
  readonly spent: ReadonlySet<number>;
  readonly cache: PhotoCache;
}

export type PhotoRefusal = 'none' | 'notHeld' | 'spent' | 'full';

export function keyRefusal(r: PhotoRule): PhotoRefusal {
  if (!r.held) return 'notHeld';
  if (panelFull(r.cache)) return 'full';
  if (r.spent.has(r.floor)) return 'spent';
  return 'none';
}

export function tollOpensPhoto(r: PhotoRule): boolean {
  return r.floor !== 0 && keyRefusal(r) === 'none';
}

export function keyOpensPhoto(r: PhotoRule): boolean {
  return keyRefusal(r) === 'none';
}

/** The outer zones whose entering or leaving opens a new photo on the floor the player stands on (issue #899). The sea's port is not one. */
export const RECHARGE_ZONES: readonly string[] = ['desert', 'ice', 'mountain'];

/**
 * A change of the outer zone the player stands in (`exteriorMapZone`; null out of any) recharges the floor's photo when it
 * enters or leaves one of the recharge zones (issue #899). Staying in one zone recharges nothing, and neither does a change
 * that touches none of them (the port, the open land).
 */
export function zoneChangeRecharges(from: string | null, to: string | null): boolean {
  if (from === to) return false;
  return (from !== null && RECHARGE_ZONES.includes(from)) || (to !== null && RECHARGE_ZONES.includes(to));
}

/** Frees the floor's photo in `spent` when the zone change recharges it, so the player may take one more there (issue #899). */
export function rechargeOnZoneChange(spent: Set<number>, floor: number, from: string | null, to: string | null): boolean {
  if (!zoneChangeRecharges(from, to) || !spent.has(floor)) return false;
  spent.delete(floor);
  return true;
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** One photo of the album as the store or a save file holds it, or null when it is not a valid photo. */
export function cleanPhoto(x: unknown): Photo | null {
  if (!isObj(x)) return null;
  const { id, slot, floor, at, src } = x;
  if (typeof id !== 'string' || !id || typeof src !== 'string' || !src.startsWith('data:image/')) return null;
  if (typeof slot !== 'number' || !Number.isInteger(slot) || slot < 0 || slot >= BOARD_COLS * BOARD_ROWS) return null;
  return { id, slot, floor: typeof floor === 'number' && Number.isFinite(floor) ? floor : 0, at: typeof at === 'number' && Number.isFinite(at) ? at : 0, src };
}

export function parsePhotos(raw: string | null): PhotoCache {
  if (!raw) return emptyCache();
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return emptyCache(); }
  if (!isObj(data) || data.v !== PHOTOS_VERSION || !Array.isArray(data.photos)) return emptyCache();
  const photos: Photo[] = [], slots = new Set<number>(), ids = new Set<string>();
  for (const x of data.photos) {
    const p = cleanPhoto(x);
    if (!p || slots.has(p.slot) || ids.has(p.id) || photos.length >= MAX_PHOTOS) continue;
    slots.add(p.slot); ids.add(p.id);
    photos.push(p);
  }
  return { v: PHOTOS_VERSION, photos };
}

export function serializePhotos(cache: PhotoCache): string {
  return JSON.stringify({ v: PHOTOS_VERSION, photos: cache.photos });
}

export class PhotoAlbum {
  private state: PhotoCache;
  private listeners = new Set<() => void>();

  constructor(private readonly store: MetaStore) {
    this.state = parsePhotos(store.read());
  }

  get cache(): PhotoCache { return this.state; }
  get count(): number { return this.state.photos.length; }
  get full(): boolean { return panelFull(this.state); }

  find(id: string): Photo | undefined { return this.state.photos.find(p => p.id === id); }

  onChange(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => { this.listeners.delete(fn); };
  }

  add(photo: { id: string; floor: number; at: number; src: string }): number | null {
    const r = addPhoto(this.state, photo);
    if (r.slot === null) return null;
    this.commit(r.cache);
    return r.slot;
  }

  remove(id: string): boolean {
    const next = removePhoto(this.state, id);
    if (next === this.state) return false;
    this.commit(next);
    return true;
  }

  /** Takes over a whole album (an imported save's union, src/save/transfer.ts), written at once. */
  replace(next: PhotoCache) {
    this.commit(next);
  }

  private commit(next: PhotoCache) {
    this.state = next;
    this.store.write(serializePhotos(next));
    for (const fn of this.listeners) fn();
  }
}

export function viewfinderRect(width: number, height: number): { x: number; y: number; size: number } {
  const size = Math.max(0, Math.min(width, height));
  return { x: (width - size) / 2, y: (height - size) / 2, size };
}

/** The zoom of the camera: 1 is the player's own view, ZOOM_MAX the closest. One step (the wheel, + and -, the pad's arrows) is ZOOM_STEP. */
export const ZOOM_MIN = 1;
export const ZOOM_MAX = 4;
export const ZOOM_STEP = 1.25;

export function clampZoom(z: number): number {
  return Number.isFinite(z) ? Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z)) : ZOOM_MIN;
}

const halfTan = (deg: number) => Math.tan(deg * Math.PI / 360);
const fovOf = (tan: number) => 2 * Math.atan(tan) * 180 / Math.PI;

/** The vertical field of view (degrees) the live view uses at a zoom: the player's field, narrowed by the zoom. */
export function zoomedFov(baseDeg: number, zoom: number): number {
  return fovOf(halfTan(baseDeg) / clampZoom(zoom));
}

/**
 * The vertical field of view (degrees) of the square photo, taken from a live view with this field and this aspect
 * (width / height). The viewfinder is the centred square of the screen (viewfinderRect), `min(width, height)` on a side:
 * the photo covers exactly that square of the view. Landscape keeps the field; portrait narrows it by the aspect.
 */
export function photoFov(liveDeg: number, aspect: number): number {
  if (!(aspect > 0)) return liveDeg;
  return fovOf(halfTan(liveDeg) * Math.min(1, aspect));
}

export function photoId(floor: number, at: number, n: number): string {
  return `p${Math.max(0, Math.floor(at)).toString(36)}-${floor}-${n}`;
}

export const PHOTO_BOARD = {
  dx: 2.0, dy: 2.5, w: 3.7, h: 2.9, inset: 0.02, pxPerBlock: 256, margin: 34,
} as const;

/** The visible prints are this many times the size they were on the wall (#500): a little overlap between neighbours is fine. */
export const PRINT_SCALE = 1.5;

export function photoBoardMount(x0: number, y0: number, z0: number): { x: number; y: number; z: number; rotY: number; w: number; h: number } {
  const b = PHOTO_BOARD;
  return { x: x0 + b.dx, y: y0 + b.dy, z: z0 + 7 - b.inset, rotY: Math.PI, w: b.w, h: b.h };
}

export function photoBoardBlocks(x0: number, y0: number, z0: number): [number, number, number][] {
  const b = PHOTO_BOARD, out: [number, number, number][] = [];
  for (let x = Math.floor(b.dx - b.w / 2); x <= Math.ceil(b.dx + b.w / 2) - 1; x++)
    for (let y = Math.floor(b.dy - b.h / 2); y <= Math.ceil(b.dy + b.h / 2) - 1; y++)
      out.push([x0 + x, y0 + y, z0 + 7]);
  return out;
}

export const POLAROID_SPOT = { col: 2, row: 4, lift: 0.45 } as const;

export function polaroidSpot(x0: number, y0: number, z0: number): { x: number; y: number; z: number } {
  return { x: x0 + POLAROID_SPOT.col + 0.5, y: y0 + POLAROID_SPOT.lift, z: z0 + POLAROID_SPOT.row + 0.5 };
}

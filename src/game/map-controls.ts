// Map display preferences and close-up pickup visibility (issue #759). Pure rules are separate from HUD rendering.
import { localStore, type MetaStore } from './meta';
import type { Device } from '../input/bindings';
import type { PickupType } from '../entities/pickups';

export const MAP_SIZE_MIN = 50, MAP_SIZE_MAX = 250, MAP_TOUCH_SIZE_MAX = 100, MAP_SIZE_STEP = 10;
export const MAP_ZOOM_MIN = 1, MAP_ZOOM_MAX = 3, MAP_ZOOM_STEP = 0.5, MAP_PICKUP_ZOOM = 2;
export function maxMapSize(device: Device): number { return device === 'touch' ? MAP_TOUCH_SIZE_MAX : MAP_SIZE_MAX; }
export function clampMapSize(n: number, device: Device = 'keyboard'): number {
  return Number.isFinite(n) ? Math.min(maxMapSize(device), Math.max(MAP_SIZE_MIN, Math.round(n / MAP_SIZE_STEP) * MAP_SIZE_STEP)) : defaultMapSize(device);
}
export function defaultMapSize(device: Device): number { return device === 'touch' ? 100 : 200; }
export function clampMapZoom(n: number): number { return Number.isFinite(n) ? Math.min(MAP_ZOOM_MAX, Math.max(MAP_ZOOM_MIN, Math.round(n / MAP_ZOOM_STEP) * MAP_ZOOM_STEP)) : 1; }
export const mapSizeStore = localStore('the-roots.map-size');
/** Missing preferences mean platform defaults. Keep the two classes separate across input changes. */
export function loadMapSize(device: Device, store: MetaStore = mapSizeStore): number {
  try { const o = JSON.parse(store.read() ?? '{}'); const n = o?.[device === 'touch' ? 'touch' : 'desktop']; return typeof n === 'number' && Number.isFinite(n) ? clampMapSize(n, device) : defaultMapSize(device); } catch { return defaultMapSize(device); }
}
export function saveMapSize(device: Device, size: number, store: MetaStore = mapSizeStore): void {
  try { const parsed = JSON.parse(store.read() ?? '{}'); const o = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}; o[device === 'touch' ? 'touch' : 'desktop'] = clampMapSize(size, device); store.write(JSON.stringify(o)); } catch { /* blocked storage leaves a usable session */ }
}
export interface MapPickup { x: number; y: number; z: number; type: PickupType; taken: boolean; item: unknown; carried: unknown }
export const MAP_PICKUP_TYPES = ['item', 'key', 'heart', 'bomb', 'part', 'flask'] as const satisfies readonly PickupType[];
export interface MapMarker { room: number; type: PickupType; count: number }

/** A visited room is discovered; adjacent/known/secret-only rooms are not. Group floor pickups by room and type.
 * No mesh, distance, current line of sight or chest contents are queried. Several of one type share a mark and count.
 */
export function floorMapPickups(picks: readonly MapPickup[], visited: ReadonlySet<number>, roomAt: (q: MapPickup) => number): MapMarker[] {
  const rooms = new Map<number, Map<PickupType, number>>();
  for (const q of picks) {
    if (q.taken || (q.type === 'item' && !q.item) || ((q.type === 'part' || q.type === 'flask') && !q.carried)) continue;
    const room = roomAt(q);
    if (room < 0 || !visited.has(room)) continue;
    let counts = rooms.get(room);
    if (!counts) { counts = new Map(); rooms.set(room, counts); }
    counts.set(q.type, (counts.get(q.type) ?? 0) + 1);
  }
  return [...rooms].flatMap(([room, counts]) => MAP_PICKUP_TYPES.flatMap(type => {
    const count = counts.get(type);
    return count ? [{ room, type, count }] : [];
  }));
}

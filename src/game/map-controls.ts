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
export interface MapPickup { x: number; y: number; z: number; type: PickupType; room: number; taken: boolean; visible: boolean; empty?: boolean }
/** Only nearby spawned, visible pickups in the player's room, never unopened chests or remote rewards. */
export function visibleMapPickups(picks: readonly MapPickup[], position: {x:number;y:number;z:number}, room: number, clear: (x:number,y:number,z:number) => boolean): MapPickup[] {
  return picks.filter(p => {
    if (p.taken || !p.visible || p.empty || (room >= 0 && p.room !== room)) return false;
    const dx = p.x - position.x, dy = p.y + 0.35 - (position.y + 1), dz = p.z - position.z;
    const dist = Math.hypot(dx, dy, dz); if (dist > 12 || Math.abs(dy) > 5) return false;
    const n = Math.ceil(dist * 2);
    for (let i = 1; i < n; i++) { const k = i / n; if (!clear(Math.floor(position.x + dx*k), Math.floor(position.y + 1 + dy*k), Math.floor(position.z + dz*k))) return false; }
    return true;
  });
}

import type { PerspectiveCamera } from 'three';
import { localStore, type MetaStore } from './meta';

export const FOV_MIN = 70;
export const FOV_MAX = 100;
export const FOV_STEP = 5;
export const FOV_DEFAULT = 75;

/**
 * The graphics options. `practiceLight`, `intentionLight`, `torchLight` and `objectLight` are optional fields added without a version
 * bump (SAVE rules, sotano-persistence §3): a record without them reads each as on, the default.
 */
export interface Settings { v: 1; fov: number; practiceLight: boolean; intentionLight: boolean; torchLight: boolean; objectLight: boolean }

export const LIGHT_DEFAULT = true;

export const settingsStore: MetaStore = localStore('the-roots.settings');

export function clampFov(v: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return FOV_DEFAULT;
  const snapped = FOV_MIN + Math.round((v - FOV_MIN) / FOV_STEP) * FOV_STEP;
  return Math.min(FOV_MAX, Math.max(FOV_MIN, snapped));
}

export function stepFov(fov: number, dir: number): number {
  return clampFov(clampFov(fov) + Math.sign(dir) * FOV_STEP);
}

export function applyFov(camera: PerspectiveCamera, v: number): number {
  const fov = clampFov(v);
  camera.fov = fov;
  camera.updateProjectionMatrix();
  return fov;
}

/**
 * The player's system asks for reduced motion (`prefers-reduced-motion: reduce`). The game has no motion
 * setting of its own yet (DECISIONS §10.4 plans one), so camera effects read this: false where it cannot be read.
 */
export function prefersReducedMotion(): boolean {
  if (reducedQuery === undefined) {
    try {
      reducedQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') ?? null : null;
    } catch {
      reducedQuery = null;
    }
  }
  return !!reducedQuery?.matches;
}
let reducedQuery: MediaQueryList | null | undefined;

export function loadSettings(store: MetaStore = settingsStore): Settings {
  const fallback = (): Settings => ({ v: 1, fov: FOV_DEFAULT, practiceLight: LIGHT_DEFAULT, intentionLight: LIGHT_DEFAULT, torchLight: LIGHT_DEFAULT, objectLight: LIGHT_DEFAULT });
  try {
    const raw = store.read();
    if (raw === null) return fallback();
    const o = JSON.parse(raw);
    if (!o || typeof o !== 'object' || o.v !== 1) return fallback();
    // each field is read on its own: a bad one reads as its default, the good ones are kept
    return {
      v: 1,
      fov: clampFov(o.fov),
      practiceLight: typeof o.practiceLight === 'boolean' ? o.practiceLight : LIGHT_DEFAULT,
      intentionLight: typeof o.intentionLight === 'boolean' ? o.intentionLight : LIGHT_DEFAULT,
      torchLight: typeof o.torchLight === 'boolean' ? o.torchLight : LIGHT_DEFAULT,
      objectLight: typeof o.objectLight === 'boolean' ? o.objectLight : LIGHT_DEFAULT,
    };
  } catch {
    return fallback();
  }
}

export function saveSettings(s: Settings, store: MetaStore = settingsStore): void {
  try {
    store.write(JSON.stringify({
      v: 1,
      fov: clampFov(s.fov),
      practiceLight: s.practiceLight !== false,
      intentionLight: s.intentionLight !== false,
      torchLight: s.torchLight !== false,
      objectLight: s.objectLight !== false,
    }));
  } catch { return; }
}

import type { PerspectiveCamera } from 'three';
import { localStore, type MetaStore } from './meta';
import { qualityOn } from '../render/quality-flags';
import { BRIGHTNESS_DESKTOP, BRIGHTNESS_STEP, BRIGHTNESS_TOUCH, clampBrightness } from '../render/brightness';

export const FOV_MIN = 70;
export const FOV_MAX = 100;
export const FOV_STEP = 5;
export const FOV_DEFAULT = 75;

/**
 * The graphics options. `practiceLight`, `intentionLight`, `torchLight` and `objectLight` are optional fields added without a version
 * bump (SAVE rules, sotano-persistence §3): a record without them reads each as on, the default. `brightness` is optional too:
 * it is written only once the player has moved the brightness bar, so a phone with no saved value keeps the touch default.
 */
export interface Settings {
  v: 1;
  fov: number;
  practiceLight: boolean;
  intentionLight: boolean;
  torchLight: boolean;
  objectLight: boolean;
  pickupPreview: boolean;
  brightness?: number;
  autoJump?: boolean;
  lookSpeed?: number;
  adaptiveQuality?: boolean;
  graphicsProfile?: number;
}

/** The brightness a player starts with while nothing is saved: today's light on a desktop, 15 % brighter on a touch device. */
export function defaultBrightness(touch: boolean): number {
  return touch ? BRIGHTNESS_TOUCH : BRIGHTNESS_DESKTOP;
}

/** The brightness in effect: the saved value when there is one, else the device's default (the saved value always wins). */
export function brightnessOf(s: Pick<Settings, 'brightness'>, touch: boolean): number {
  return typeof s.brightness === 'number' ? clampBrightness(s.brightness) : defaultBrightness(touch);
}

/** One step of the brightness bar in a direction (dir above 0 brighter, below 0 darker), clamped to the range. */
export function stepBrightness(v: number, dir: number): number {
  return clampBrightness(clampBrightness(v) + Math.sign(dir) * BRIGHTNESS_STEP);
}

export const LOOK_SPEED_MIN = 50;
export const LOOK_SPEED_MAX = 200;
export const LOOK_SPEED_STEP = 10;
export const LOOK_SPEED_DEFAULT = 100;

export function clampLookSpeed(v: unknown): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return LOOK_SPEED_DEFAULT;
  return Math.min(LOOK_SPEED_MAX, Math.max(LOOK_SPEED_MIN, Math.round(v / LOOK_SPEED_STEP) * LOOK_SPEED_STEP));
}

export function stepLookSpeed(v: number, dir: number): number {
  return clampLookSpeed(clampLookSpeed(v) + Math.sign(dir) * LOOK_SPEED_STEP);
}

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

function qualityProfile(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 3 ? value : 0;
}

export function loadSettings(store: MetaStore = settingsStore): Settings {
  const fallback = (): Settings => ({
    v: 1, fov: FOV_DEFAULT, pickupPreview: true,
    practiceLight: LIGHT_DEFAULT, intentionLight: LIGHT_DEFAULT, torchLight: LIGHT_DEFAULT, objectLight: LIGHT_DEFAULT,
    ...(qualityOn && { adaptiveQuality: true, graphicsProfile: 0 }),
  });
  try {
    const raw = store.read();
    if (raw === null) return fallback();
    const o = JSON.parse(raw);
    if (!o || typeof o !== 'object' || o.v !== 1) return fallback();
    // each field is read on its own: a bad one reads as its default, the good ones are kept
    const out: Settings = {
      v: 1,
      fov: clampFov(o.fov),
      practiceLight: typeof o.practiceLight === 'boolean' ? o.practiceLight : LIGHT_DEFAULT,
      intentionLight: typeof o.intentionLight === 'boolean' ? o.intentionLight : LIGHT_DEFAULT,
      torchLight: typeof o.torchLight === 'boolean' ? o.torchLight : LIGHT_DEFAULT,
      objectLight: typeof o.objectLight === 'boolean' ? o.objectLight : LIGHT_DEFAULT,
      pickupPreview: o.pickupPreview !== false,
    };
    // no brightness field (an older record, or a player who never moved the bar): brightnessOf gives the device default
    if (typeof o.brightness === 'number' && Number.isFinite(o.brightness)) out.brightness = clampBrightness(o.brightness);
    if (typeof o.autoJump === 'boolean') out.autoJump = o.autoJump;
    if (typeof o.lookSpeed === 'number' && Number.isFinite(o.lookSpeed)) out.lookSpeed = clampLookSpeed(o.lookSpeed);
    if (qualityOn) {
      out.adaptiveQuality = o.adaptiveQuality !== false;
      out.graphicsProfile = qualityProfile(o.graphicsProfile);
    }
    return out;
  } catch {
    return fallback();
  }
}

export function saveSettings(s: Settings, store: MetaStore = settingsStore): void {
  try {
    const raw = store.read();
    const previous = raw === null ? null : JSON.parse(raw);
    if (raw !== null && previous?.v !== 1) return;
    const record: Settings = {
      v: 1,
      fov: clampFov(s.fov),
      practiceLight: s.practiceLight !== false,
      intentionLight: s.intentionLight !== false,
      torchLight: s.torchLight !== false,
      objectLight: s.objectLight !== false,
      pickupPreview: s.pickupPreview !== false,
    };
    if (typeof s.brightness === 'number') record.brightness = clampBrightness(s.brightness);
    if (typeof s.autoJump === 'boolean') record.autoJump = s.autoJump;
    if (typeof s.lookSpeed === 'number') record.lookSpeed = clampLookSpeed(s.lookSpeed);
    if (qualityOn) {
      record.adaptiveQuality = (s.adaptiveQuality ?? previous?.adaptiveQuality) !== false;
      record.graphicsProfile = qualityProfile(s.graphicsProfile ?? previous?.graphicsProfile);
    } else {
      if (previous?.adaptiveQuality !== undefined) record.adaptiveQuality = previous.adaptiveQuality;
      if (previous?.graphicsProfile !== undefined) record.graphicsProfile = previous.graphicsProfile;
    }
    store.write(JSON.stringify(record));
  } catch { return; }
}

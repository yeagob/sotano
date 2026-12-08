// The player's mixer (issue #217, #618): two mute switches (music and sound effects, muted separately, from the main menu)
// and three volume levels (general, music and sound effects, each 0 to 100 in steps of 10). Every audio bus reads
// `isMuted` and `volumeShare` and listens to `onMixChange`; nothing else writes these values.
// The choices are kept per browser (localStorage, best effort: a private window or a blocked store just forgets them).

export type Bus = 'music' | 'sfx';
/** A volume level: `general` scales everything, `music` and `sfx` each their own bus. */
export type Volume = 'general' | 'music' | 'sfx';

export const VOLUME_STEP = 10;
export const VOLUME_DEFAULT = 100;

const KEY: Record<Bus, string> = { music: 'roots.mute.music', sfx: 'roots.mute.sfx' };
const VOLUME_KEY: Record<Volume, string> = { general: 'roots.volume.general', music: 'roots.volume.music', sfx: 'roots.volume.sfx' };

function read(bus: Bus): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(KEY[bus]) === '1';
  } catch {
    return false;
  }
}

function write(bus: Bus, on: boolean): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(KEY[bus], on ? '1' : '0');
  } catch {
    /* no store: the choice lasts this page only */
  }
}

/** A volume read from the store: an integer from 0 to 100 in steps of VOLUME_STEP; anything else is the default. */
export function cleanVolume(raw: unknown): number {
  const n = typeof raw === 'string' ? Number(raw) : raw;
  if (typeof n !== 'number' || !Number.isFinite(n)) return VOLUME_DEFAULT;
  const snapped = Math.round(n / VOLUME_STEP) * VOLUME_STEP;
  return Math.min(100, Math.max(0, snapped));
}

function readVolume(v: Volume): number {
  try {
    return typeof localStorage !== 'undefined' ? cleanVolume(localStorage.getItem(VOLUME_KEY[v])) : VOLUME_DEFAULT;
  } catch {
    return VOLUME_DEFAULT;
  }
}

function writeVolume(v: Volume, n: number): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(VOLUME_KEY[v], String(n));
  } catch {
    /* no store: the level lasts this page only */
  }
}

const muted: Record<Bus, boolean> = { music: read('music'), sfx: read('sfx') };
const volumes: Record<Volume, number> = { general: readVolume('general'), music: readVolume('music'), sfx: readVolume('sfx') };
const listeners = new Set<() => void>();

/** Whether a bus is muted by the player. */
export function isMuted(bus: Bus): boolean {
  return muted[bus];
}

/** Mute or unmute a bus. A change is kept and told to every listener; the same value does nothing. */
export function setMuted(bus: Bus, on: boolean): void {
  if (muted[bus] === on) return;
  muted[bus] = on;
  write(bus, on);
  for (const fn of listeners) fn();
}

/** Flip a bus and return its new state. */
export function toggleMuted(bus: Bus): boolean {
  setMuted(bus, !muted[bus]);
  return muted[bus];
}

/** A volume level, 0 to 100 (a multiple of VOLUME_STEP). */
export function volumeOf(v: Volume): number {
  return volumes[v];
}

/** Sets a volume level. The value is cleaned (a multiple of VOLUME_STEP within 0 to 100); a change is kept and told to
 *  every listener, and the same value does nothing. Returns the level now. */
export function setVolume(v: Volume, n: number): number {
  const next = cleanVolume(n);
  if (volumes[v] === next) return next;
  volumes[v] = next;
  writeVolume(v, next);
  for (const fn of listeners) fn();
  return next;
}

/** A volume level as a gain share, 0 to 1: what a bus multiplies its level by. */
export function volumeShare(v: Volume): number {
  return volumes[v] / 100;
}

/** The share a bus plays at: its own level times the general level (the mute is separate). */
export function busShare(bus: Bus): number {
  return volumeShare('general') * volumeShare(bus);
}

/** Run `fn` on every change of a switch or a level. Returns the function that stops listening. */
export function onMixChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

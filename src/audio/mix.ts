// The player's two mute switches (issue #217): music and sound effects are muted separately, from the main menu.
// Every audio bus reads `isMuted` and listens to `onMixChange`; nothing else writes these flags.
// The choice is kept per browser (localStorage, best effort: a private window or a blocked store just forgets it).

export type Bus = 'music' | 'sfx';

const KEY: Record<Bus, string> = { music: 'roots.mute.music', sfx: 'roots.mute.sfx' };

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

const muted: Record<Bus, boolean> = { music: read('music'), sfx: read('sfx') };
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

/** Run `fn` on every change of either switch. Returns the function that stops listening. */
export function onMixChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

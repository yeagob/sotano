import { PALETTE, type PalToken } from '../content/palette';
import { WORM } from '../entities/sand-worm';
import type { RideEvent } from '../entities/sand-worm';

/** The calm bar's colours (owner, #648; DECISIONS §15.5): empty it is the cold of a projection's bar, full the gold of alliance. */
export const CALM_FROM: PalToken = 'cold.body';
export const CALM_TO: PalToken = 'light.gold';

/** The calm bar's fill at a ratio: a straight blend from CALM_FROM (empty) to CALM_TO (full), as #RRGGBB. */
export function calmColour(ratio: number): string {
  const k = Math.max(0, Math.min(1, ratio));
  const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const a = rgb(PALETTE[CALM_FROM]), b = rgb(PALETTE[CALM_TO]);
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join('').toUpperCase();
}

export interface WormBarFacts {
  visible: boolean; dead: boolean; tamed: boolean; warmth: number; rider: { seg: number } | null; clock: number; calmAt: number;
}

/**
 * The calm bar (owner, #648), in the boss slot: it shows only while taming is under way, never for the mere sight of
 * the worm. A wild worm shows it from the first counted hit on its head, while the rider stays on the head, and for
 * BAR_LINGER_S after the last counted hit; a tame worm shows it full ("it obeys you") while the rider is seated on its
 * head, steering. A real room boss always has priority (the caller).
 */
export function wormFeedback(w: WormBarFacts | null, player: { dead: boolean }): { tamed: boolean; warmth: number; ratio: number; fill: string } | null {
  if (!w || !w.visible || w.dead || player.dead) return null;
  const onHead = w.rider?.seg === 0;
  const warmth = Math.max(0, Math.min(w.warmth, WORM.tamePower));
  if (w.tamed) return onHead ? { tamed: true, warmth, ratio: 1, fill: calmColour(1) } : null;
  if (!(warmth > 0) || !(onHead || w.clock - w.calmAt <= WORM.barLingerS)) return null;
  const ratio = warmth / WORM.tamePower;
  return { tamed: false, warmth, ratio, fill: calmColour(ratio) };
}

/** Seated means steering, not merely standing on any part of the back. */
export function wormRideNotice(wasSeated: boolean, seated: boolean, ride: RideEvent): 'worm.piloting' | 'worm.riding' | null {
  return !wasSeated && seated ? 'worm.piloting' : ride === 'mounted' && !seated ? 'worm.riding' : null;
}

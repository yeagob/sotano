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
 * The calm bar (owner, #648), in the boss slot: it shows only while a positive intention has just hit the head from
 * above, never for the mere sight of the worm nor for a rider who stands on the head without casting. A wild worm
 * shows it for BAR_LINGER_S after each counted hit (`calmAt`, set only by a hit that counts, which is always from
 * above: see SandWorm.intention), then it goes. A tame worm shows it full ("it obeys you") while the rider is seated
 * on its head, steering (owner's answer 7). A real room boss always has priority (the caller).
 */
export function wormFeedback(w: WormBarFacts | null, player: { dead: boolean }): { tamed: boolean; warmth: number; ratio: number; fill: string } | null {
  if (!w || !w.visible || w.dead || player.dead) return null;
  const warmth = Math.max(0, Math.min(w.warmth, WORM.tamePower));
  if (w.tamed) return w.rider?.seg === 0 ? { tamed: true, warmth, ratio: 1, fill: calmColour(1) } : null;
  const since = w.clock - w.calmAt;
  if (!(warmth > 0) || !(since >= 0 && since <= WORM.barLingerS)) return null;
  const ratio = warmth / WORM.tamePower;
  return { tamed: false, warmth, ratio, fill: calmColour(ratio) };
}

/**
 * Seated means steering, not merely standing on any part of the back. `tameCard`: the tame card has just opened
 * (#648); it already says the rider steers, so the piloting toast is not stacked on it.
 */
export function wormRideNotice(wasSeated: boolean, seated: boolean, ride: RideEvent, tameCard = false): 'worm.piloting' | 'worm.riding' | null {
  if (!wasSeated && seated) return tameCard ? null : 'worm.piloting';
  return ride === 'mounted' && !seated ? 'worm.riding' : null;
}

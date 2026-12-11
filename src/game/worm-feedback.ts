import { PALETTE, type PalToken } from '../content/palette';
import { WORM } from '../entities/sand-worm';
import type { RideEvent } from '../entities/sand-worm';

/** The calm's colours on the worm (owner, #648; DECISIONS §15.5): calm 0 is the cold of a projection's bar, tame the gold of alliance. */
export const CALM_FROM: PalToken = 'cold.body';
export const CALM_TO: PalToken = 'light.gold';

/** The calm's colour at a ratio: a straight blend from CALM_FROM (nothing) to CALM_TO (tame), as #RRGGBB. */
export function calmColour(ratio: number): string {
  const k = Math.max(0, Math.min(1, ratio));
  const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const a = rgb(PALETTE[CALM_FROM]), b = rgb(PALETTE[CALM_TO]);
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join('').toUpperCase();
}

export interface WormCalmFacts { tamed: boolean; warmth: number; clock: number; calmAt: number }

/**
 * The calm on the worm itself (owner, #648: no bar): its joints and the top of its head take the calm's colour, cold to
 * gold. It shows for CALM_SHOW_S after each counted hit (`calmAt`, set only by a hit that counts, which is always a
 * positive intention on the head from above: see SandWorm.intention), then they go back to their own colours. `lasting`
 * (the joints): a tame worm keeps the gold for good; the head's top, under the rider's feet, goes back to its copper.
 * Returns the colour, or null for the part's own colour. The swallowed blasts never enter it.
 */
export function wormCalmShade(w: WormCalmFacts | null, lasting = true): string | null {
  if (!w) return null;
  if (w.tamed && lasting) return calmColour(1);
  const warmth = w.tamed ? WORM.tamePower : Math.max(0, Math.min(w.warmth, WORM.tamePower)), since = w.clock - w.calmAt;
  if (!(warmth > 0) || !(since >= 0 && since <= WORM.calmShowS)) return null;
  return calmColour(warmth / WORM.tamePower);
}

/** Red added to the head's colour by each swallowed blast (owner, #648), on the 0 to 255 channel. */
export const BLAST_RED = 100;

/**
 * The head reddened by its swallowed blasts (owner, #648): +BLAST_RED on the red channel per blast, clamped to 255;
 * green and blue are kept. Separate from the calm: it never changes the taming, and the calm never changes it.
 */
export function blastRedden(hex: string, blasts: number): string {
  const n = Math.max(0, Math.floor(blasts) || 0);
  const r = Math.min(255, parseInt(hex.slice(1, 3), 16) + BLAST_RED * n);
  return ('#' + r.toString(16).padStart(2, '0') + hex.slice(3, 7)).toUpperCase();
}

export interface WormSlotFacts { visible: boolean; dead: boolean; tamed: boolean; rider: { seg: number } | null; mouthBlasts: number }

/** What the worm shows in the boss slot: the control state of a tame worm, or the swallowed blasts of a wild one. */
export type WormSlot = { kind: 'obeys' } | { kind: 'blasts'; n: number; total: number };

/**
 * The boss slot for the worm (#648), text only, never a calm bar. Seated on a tame head: "it obeys you", the control
 * state (owner's answer 7). A wild worm out of the sand that has swallowed blasts: their count, its own display
 * (owner: separate from the calm, not mixed into it). Otherwise nothing. A real room boss always has priority (the caller).
 */
export function wormSlot(w: WormSlotFacts | null, player: { dead: boolean }): WormSlot | null {
  if (!w || !w.visible || w.dead || player.dead) return null;
  if (w.tamed) return w.rider?.seg === 0 ? { kind: 'obeys' } : null;
  const n = Math.max(0, Math.min(WORM.mouthBlasts, Math.floor(w.mouthBlasts)));
  return n > 0 ? { kind: 'blasts', n, total: WORM.mouthBlasts } : null;
}

/**
 * Seated means steering, not merely standing on any part of the back. `tameCard`: the tame card has just opened
 * (#648); it already says the rider steers, so the piloting toast is not stacked on it.
 */
export function wormRideNotice(wasSeated: boolean, seated: boolean, ride: RideEvent, tameCard = false): 'worm.piloting' | 'worm.riding' | null {
  if (!wasSeated && seated) return tameCard ? null : 'worm.piloting';
  return ride === 'mounted' && !seated ? 'worm.riding' : null;
}

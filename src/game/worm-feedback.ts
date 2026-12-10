import { WORM } from '../entities/sand-worm';
import type { RideEvent } from '../entities/sand-worm';

/** Only live, nearby worms (or the rider) need the boss slot. A real room boss always has priority. */
export function wormFeedback(w: { visible: boolean; dead: boolean; tamed: boolean; warmth: number; mouthBlasts: number; rider: unknown; head: { x: number; z: number } } | null,
  player: { dead: boolean; x: number; z: number }): { tamed: boolean; warmth: number; blasts: number; ratio: number } | null {
  if (!w || !w.visible || w.dead || player.dead || (!w.rider && Math.hypot(w.head.x - player.x, w.head.z - player.z) > 128)) return null;
  const warmth = Math.max(0, Math.min(w.warmth, WORM.tamePower));
  const blasts = Math.max(0, Math.min(w.mouthBlasts, WORM.mouthBlasts));
  // Imported allied worms may retain the legacy hit count; the display is complete without touching the save.
  return { tamed: w.tamed, warmth, blasts, ratio: w.tamed ? 1 : warmth / WORM.tamePower };
}

/** Seated means steering, not merely standing on any part of the back. */
export function wormRideNotice(wasSeated: boolean, seated: boolean, ride: RideEvent): 'worm.piloting' | 'worm.riding' | null {
  return !wasSeated && seated ? 'worm.piloting' : ride === 'mounted' && !seated ? 'worm.riding' : null;
}

// The photo waits for the block-break effects of its press (issue #1090). Both sides run on game time: the effects
// and the wait advance with the world's clock, so a test is deterministic.

/** The longest a photo waits for the break effects alive at its press, in game seconds. */
export const PHOTO_SETTLE_CAP = 1.0;

/**
 * The game time at which a photo pressed at `pressAt` may be taken: when the break effects that were alive at the press
 * have ended (`effectsEndAt`, the latest end among them), never later than the cap and never before the press.
 */
export function photoSettleAt(pressAt: number, effectsEndAt: number): number {
  return Math.min(pressAt + PHOTO_SETTLE_CAP, Math.max(pressAt, effectsEndAt));
}

/** Whether a photo that settles at `settleAt` may be taken at game time `now`. */
export function photoSettled(now: number, settleAt: number): boolean {
  return now >= settleAt;
}

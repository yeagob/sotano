import type { Enemy } from '../enemies/types';

/** Size added by each warm love shot that reaches a friendly creature (1 is the size it is born at). */
export const GROWTH_STEP = 0.25;
/** The largest size a friendly creature grows to: three times its birth size. */
export const GROWTH_MAX = 3;

/** Only neutral creatures grow. Converted allies can heal, but keep their size. */
export const growsUnder = (e: Enemy) => e.faction === 'neutral' && e.tags.has('creature');

/** The size after one more love shot, never past GROWTH_MAX. */
export const grownScale = (scale: number) => Math.min(GROWTH_MAX, scale + GROWTH_STEP);

/** The size after one negative shot: one step smaller, never below the birth size. */
export const shrunkScale = (scale: number) => Math.max(1, scale - GROWTH_STEP);

export function setScale(e: Enemy, scale: number) {
  e.scale = Math.min(GROWTH_MAX, Math.max(1, scale));
  e.body.hw = e.spec.size[0] * bodyScale(e);
  e.body.h = e.spec.size[1] * bodyScale(e);
}

export const bodyScale = (e: Pick<Enemy, 'spec' | 'scale'>) => isImaginationBeing(e) ? 1 : e.scale;

export const transcendProgress = (e: Pick<Enemy, 'scale'>) => (e.scale - 1) / (GROWTH_MAX - 1);

export const restoreScale = (e: Enemy, scale: number) =>
  setScale(e, isImaginationBeing(e) ? Math.min(GROWTH_MAX - GROWTH_STEP, scale) : scale);

/** The thirteen 01L Beings of Imagination, not other wildlife or projections. */
export const isImaginationBeing = (e: Pick<Enemy, 'spec'>) =>
  e.spec.kind === 'creature' && e.spec.surface === '01L' && !e.spec.presence;

/** A player-caused hit takes exactly one of three lives, however powerful it is.
 * Retain existing hp/maxHp and healing/save semantics, including fractional old health. */
export const IMAGINATION_HITS = 3;
export const imaginationHpAfterHit = (hp: number, maxHp: number) => {
  const lives = Math.max(0, Math.min(IMAGINATION_HITS, Math.ceil(hp / maxHp * IMAGINATION_HITS - 1e-9)));
  return maxHp * Math.max(0, lives - 1) / IMAGINATION_HITS;
};

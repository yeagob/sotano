// The port practice uses the normal water probes; these multipliers never modify the run-wide stats.
import type { DamageKind } from '../core/damage';

export const WU_WEI_SWIM = 1.9;
export const WU_WEI_ASCENT = 1.6;
/** Target height of a voluntary breach above the water surface, in blocks. */
export const WU_WEI_BREACH_HEIGHT = 10;
export const WU_WEI_DAMAGE = 1.35;
export const WU_WEI_BONUS_CAP = 6;

export function wuWeiAttackKind(kind: DamageKind): boolean {
  return kind === 'intent' || kind === 'cut' || kind === 'beam' || kind === 'melee'
    || kind === 'kick' || kind === 'projectile' || kind === 'explosion' || kind === 'item';
}

/** The live actor pipeline checks ownership, polarity, and water at both ends before calling this. */
export function wuWeiDamage(points: number): number {
  return points > 0 ? points + Math.min(points * (WU_WEI_DAMAGE - 1), WU_WEI_BONUS_CAP) : points;
}

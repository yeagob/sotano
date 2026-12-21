import type { Stats } from '../core/stats';

export const HEARTH = 'hearth';

export function hearthCastingStats(stats: Stats, active: boolean, touchingFire: boolean): Stats {
  return active && touchingFire
    ? { ...stats, damage: stats.damage * 1.75, fireRate: stats.fireRate * 1.25 }
    : stats;
}

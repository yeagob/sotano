import type { StatName } from '../../core/stats';
import type { StatModSpec } from '../../items/types';

// Increase genuine scalable benefits. Ability flags and counts stay unchanged, as do
// gravity (a trade-off) and signed luck (a multiplier could magnify a penalty).
// Zero advantages stay zero; the shared caps and whole-heart rules still apply.
const SCALED: readonly StatName[] = [
  'damage', 'fireRate', 'shotSpeed', 'range', 'size', 'mining', 'moveSpeed', 'jump', 'reach',
  'kick', 'throw', 'crush', 'maxHearts', 'invuln', 'bombRadius', 'bombDamage', 'breath',
  'lavaWalk', 'magnet',
];

export const ordinaryStatBonus = (factor: number): StatModSpec[] =>
  SCALED.map(stat => ({ stat, layer: 'mul', value: factor }));

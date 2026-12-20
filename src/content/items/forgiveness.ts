import { pal } from '../palette';
import type { StatName } from '../../core/stats';
import { defineItem, type StatModSpec } from '../../items/types';

// Increase genuine scalable benefits. Ability flags and counts stay unchanged, as do
// gravity (a trade-off) and signed luck (a multiplier could magnify a penalty).
// Zero advantages stay zero; the shared caps and whole-heart rules still apply.
const SCALED: readonly StatName[] = [
  'damage', 'fireRate', 'shotSpeed', 'range', 'size', 'mining', 'moveSpeed', 'jump', 'reach',
  'kick', 'throw', 'crush', 'maxHearts', 'invuln', 'bombRadius', 'bombDamage', 'breath',
  'lavaWalk', 'magnet',
];

const modifiers = (factor: number): StatModSpec[] => [
  ...SCALED.map(stat => ({ stat, layer: 'mul' as const, value: factor })),
  { stat: 'carry', layer: 'add', value: 1 },
];

export default defineItem({
  id: 'forgiveness',
  name: 'Forgive',
  description: 'Forgiving transforms the past: you reclaim the energy that was trapped in the conflict',
  effect: 'Improves all your stats by 14% and adds 1 inventory slot',
  pools: { treasure: 1 },
  tags: ['heart', 'emotion'],
  color: pal('path.emotion.glow'),
  quality: 4,
  icon: {
    rows: [
      '............',
      '.....pp.....',
      '....phpd....',
      '....phpd....',
      '...phpdds...',
      '...phpdds...',
      '..phhpdsss..',
      '..phhpdsss..',
      '..hhdpddss..',
      '...sdpsss...',
      '...ss.sss...',
      '...ss.sss...',
    ],
    palette: { p: pal('bone.paper'), h: pal('copper.hi'), d: pal('path.emotion.glow'), s: pal('path.emotion.base') },
  },
  copyStats: [modifiers(1.14), modifiers(1.07)],
  copyStatsRepeatLast: true,
});

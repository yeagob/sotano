import { pal } from '../palette';
import { ordinaryStatBonus } from './ordinary-stat-bonus';
import { defineItem, type StatModSpec } from '../../items/types';

const modifiers = (factor: number): StatModSpec[] => [
  ...ordinaryStatBonus(factor),
  { stat: 'carry', layer: 'add', value: 1 },
];

export default defineItem({
  id: 'forgiveness',
  name: 'Forgive',
  description: 'Forgiving transforms the past: you reclaim the energy that was trapped in the conflict',
  effect: 'Improves all your stats by 14% and adds 1 inventory slot. Each further copy improves them by 7% more and adds 1 more slot.',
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

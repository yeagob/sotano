import { pal } from '../palette';
import { defineItem } from '../../items/types';
import { pct, stackOnDrink } from './stacking';

export default defineItem({
  id: 'herbalism',
  name: "Stay Hydrated",
  description: "We’re mostly water. When we don’t stay hydrated, we lose strength.",
  effect: "Increases your force by 13%. Each of the first five potions you consume adds 13 percentage points, up to 78%.",
  pools: { treasure: 0.5 },
  tags: ['root', 'body', 'potion', 'nourish'],
  color: pal('path.body.glow'),
  quality: 1,
  icon: {
    rows: [
      '....bbbb....',
      '....b..b....',
      '....b..b....',
      '...b....b...',
      '..b......b..',
      '..bcc..ccb..',
      '..bwwccwwb..',
      '..bwwwwwwb..',
      '..bwwwwwwb..',
      '..bwwwwwwb..',
      '...bbbbbb...',
      '............',
    ],
    palette: { b: pal('item.hydration.glass'), c: pal('item.hydration.waterline'), w: pal('item.hydration.water') },
  },
  stackable: false,
  stack: { max: 6, initial: 1, stats: [{ stat: 'damage', layer: 'mul', value: 1.13 }] },
  hooks: [stackOnDrink('potion', n => ({ value: pct(n, 0.13) }), true)],
  messages: { stack: "Stay Hydrated ({n}/6): force +{value}%" },
});

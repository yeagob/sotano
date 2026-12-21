import { pal } from '../palette';
import { defineItem } from '../../items/types';
import { pct, stackOf, stackOnDrink } from './stacking';

export default defineItem({
  id: 'mindfuleating',
  name: 'Mindful Eating',
  description: 'Taste every bite, notice when you are full, and let the meal settle the body.',
  effect: 'Every meal you eat: move speed +5%, up to 6 times (starts at 1). Each copy keeps its own count, so two copies give twice as much per meal.',
  pools: { treasure: 0.5 },
  tags: ['root', 'body', 'meal', 'nourish'],
  color: pal('path.body.glow'),
  quality: 1,
  icon: {
    rows: [
      '............',
      '......cc....',
      '.....ccb....',
      '...d.b......',
      '..cccacc....',
      '.cdccccc....',
      '.cdccccd..d.',
      '.cccccdd....',
      '.bccccccd.d.',
      '..bbcccbb...',
      '...aa.aa....',
      '............',
    ],
    palette: { a: pal('mat.grass.outline'), b: pal('path.body.dark'), c: pal('path.body.base'), d: pal('bone.paper') },
  },
  stack: stackOf(6, [{ stat: 'moveSpeed', layer: 'add', value: 0.05 }]),
  hooks: [stackOnDrink('meal', n => ({ value: pct(n, 0.05) }))],
  messages: { stack: 'Mindful Eating ×{n}: move speed +{value}%' },
  onGain: api => { api.addStack(1); },
});

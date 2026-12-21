import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'stoic',
  name: 'Stoic Resolve',
  description: 'Weighty, steady intentions: more force, and they drop hard.',
  effect: 'Force +2. Intentions are 40% bigger and drop twice as fast. Each copy adds Force +2 again; the size and drop bonuses add up: two copies give 80% bigger and three times as fast.',
  inspiredBy: 'Marcus Aurelius, Meditations; Epictetus, Enchiridion',
  pools: { treasure: 1, boss: 1 },
  tags: ['sacral', 'will', 'intent'],
  color: pal('path.will.glow'),
  quality: 2,
  // Stoic Resolve: a stone column bearing a heavy, unbroken lintel.
  icon: {
    rows: [
      '............',
      '.cccccccccc.',
      '.bdcbbbbcdb.',
      '..ddddddaa..',
      '..d.cbcb....',
      '.dd.cbcb....',
      '.dd.cbcb....',
      '.d..cbcb....',
      '...ccccbb...',
      '..dbbbbbba..',
      '.cccccccbba.',
      '............',
    ],
    palette: { a: pal('rock.f2.dark'), b: pal('path.emotion.glow'), c: pal('bone.paper'), d: pal('path.will.glow') },
  },
  stats: [
    { stat: 'damage', layer: 'add', value: 2 },
    { stat: 'gravity', layer: 'mul', value: 2 },
    { stat: 'size', layer: 'mul', value: 1.4 },
  ],
});

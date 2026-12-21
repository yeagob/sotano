import { pal } from '../palette';
import { defineItem } from '../../items/types';
import { pct, stackOnDrink } from './stacking';

export default defineItem({
  id: 'harahachibu',
  name: "Eat Without Filling Up",
  description: "When you eat until you’re too full, your body feels clumsy and heavy.",
  effect: "Increases your jump height by 13%. Each of the first five meals you consume adds 13 percentage points, up to 78%.",
  pools: { treasure: 0.5 },
  tags: ['root', 'body', 'meal', 'nourish'],
  color: pal('path.body.glow'),
  quality: 1,
  icon: {
    rows: [
      '............',
      '............',
      '............',
      '............',
      '.cccccccccc.',
      '.b........b.',
      '.b........b.',
      '..b......b..',
      '..bcddddcb..',
      '...bccccb...',
      '....bbbb....',
      '............',
    ],
    palette: { b: pal('path.body.dark'), c: pal('path.body.base'), d: pal('bone.paper') },
  },
  stackable: false,
  stack: { max: 6, initial: 1, stats: [{ stat: 'jump', layer: 'mul', value: 1.13 }] },
  hooks: [stackOnDrink('meal', n => ({ value: pct(n, 0.13) }), true)],
  messages: { stack: "Eat Without Filling Up ({n}/6): jump height +{value}%" },
});

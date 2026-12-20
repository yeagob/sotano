import { pal } from '../palette';
import { defineItem } from '../../items/types';
import { pct, stackOnDrink } from './stacking';

export default defineItem({
  id: 'grace',
  name: "Give Thanks for Your Food",
  description: "Being thankful for our food helps every bite sit a little better",
  effect: "Increases your fire rate by 13%. Each of your first five meals adds another 13 percentage points.",
  pools: { treasure: 0.5 },
  tags: ['heart', 'emotion', 'meal', 'nourish'],
  color: pal('path.emotion.glow'),
  quality: 1,
  icon: {
    rows: [
      '............',
      '...v..v..v..',
      '..v..v..v...',
      '...v..v..v..',
      '....v..v....',
      '..wwwwwwww..',
      '.wwccwwccww.',
      '.vvwwwwwwvv.',
      '..vvvdvdvv..',
      '...dvvvvd...',
      '....dddd....',
      '............',
    ],
    palette: { d: pal('rock.f4.base'), v: pal('path.mind.base'), w: pal('bone.paper'), c: pal('copper.hi') },
  },
  stackable: false,
  stack: { max: 6, initial: 1, stats: [{ stat: 'fireRate', layer: 'mul', value: 1.13 }] },
  hooks: [stackOnDrink('meal', n => ({ value: pct(n, 0.13) }), true)],
  messages: { stack: 'Give Thanks for Your Food ({n}/6): fire rate +{value}%' },
});

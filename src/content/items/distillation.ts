import { pal } from '../palette';
import { defineItem } from '../../items/types';
import { pct, stackOf, stackOnDrink } from './stacking';

export default defineItem({
  id: 'distillation',
  name: 'Macerate',
  description: 'Given time and patience, everything yields its essence.',
  effect: 'Jump height +7%. Each potion you drink adds another 7 percentage points, up to +49%.',
  pools: { treasure: 0.5 },
  tags: ['solar', 'mind', 'potion', 'nourish'],
  color: pal('path.mind.glow'),
  quality: 1,
  icon: {
    rows: [
      '............',
      '...ssssss...',
      '...wwwwww...',
      '...ssssss...',
      '..w......w..',
      '..w.pppp.w..',
      '..wppppgpw..',
      '..wppgggpw..',
      '..wpgghppw..',
      '..wphppppw..',
      '...wwwwww...',
      '............',
    ],
    palette: { s: pal('ink.ash'), w: pal('bone.paper'), p: pal('path.mind.base'), g: pal('path.body.glow'), h: pal('path.body.base') },
  },
  stackable: false,
  stack: { ...stackOf(7, [{ stat: 'jump', layer: 'add', value: 0.07 }]), initial: 1 },
  hooks: [stackOnDrink('potion', n => ({ value: pct(n, 0.07) }))],
  messages: { stack: 'Macerate ({n}/7): jump +{value}%' },
});

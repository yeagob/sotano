import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'shield',
  name: 'Shield',
  description: 'In the leap nothing can hold you. While your feet are off the ground, you belong to no one\'s grip.',
  effect: 'While you are in the air nothing reaches you: no damage, push, hold, freeze, drain, capture or wind. On the ground you are as before.',
  inspiredBy: 'The shield, an old symbol of protection (heraldry and myth)',
  pools: { sky: 1 },
  tags: ['crown', 'will'],
  color: pal('path.will.glow'),
  quality: 4,
  icon: {
    rows: [
      '............',
      '....pppp....',
      '.pppuuuuppp.',
      '.u...pp...u.',
      '.u..pppp..u.',
      '.u.pppppp.u.',
      '.u...pp...u.',
      '..u..pp..u..',
      '..iu.pp.ui..',
      '...iuuuii...',
      '.....uu.....',
      '............',
    ],
    palette: { i: pal('path.will.shadow'), p: pal('bone.paper'), u: pal('path.will.glow') },
  },
  stats: [{ stat: 'airShield', layer: 'add', value: 1 }],
});

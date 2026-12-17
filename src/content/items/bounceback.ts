import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

export default defineItem({
  id: 'bounceback',
  name: 'Bounce Back',
  description: 'Knocked down, it comes back up.',
  effect: 'Intentions that don\'t break a block bounce off it, up to 2 times, keeping 75% of their speed each time.',
  inspiredBy: 'Resilience (developmental psychology: bouncing back from setbacks)',
  pools: { treasure: 1 },
  tags: ['sacral', 'will', 'intent'],
  color: pal('path.will.glow'),
  quality: 2,
  // One knee still down, one foot planted. The shot turns at the hip and rises along the lifted arm.
  icon: {
    rows: [
      '............',
      '.....pp..bp.',
      '.b...pp..bb.',
      '.b......bo..',
      '..boooobo...',
      '..obooob....',
      '..o.bobooo..',
      '.o..opo..o..',
      '....oo...o..',
      '.ooooo...oo.',
      '.aaaa....aa.',
      '............',
    ],
    palette: { a: pal('path.will.shadow'), o: pal('path.will.glow'), b: pal('path.emotion.glow'), p: pal('bone.paper') },
  },
  hooks: [
    hook('fire', e => { e.intent.bounces += 2; }, { id: 'rebound', priority: 20 }),
  ],
});

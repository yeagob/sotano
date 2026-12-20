import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'guarding-the-centre',
  name: 'Slow Down',
  description: 'Slow down, stop rushing. Where do you think you’re going so fast?',
  effect: 'Ice crystals orbit you. When a projection or creature comes close, one leaves its orbit, flies towards the target and freezes it on impact.',
  pools: { sky: 1 },
  tags: ['crown', 'body'],
  color: pal('path.body.glow'),
  quality: 2,
  stackable: false,
  icon: {
    rows: [
      '............',
      '.a..........',
      'aba...p.....',
      '.b...ppp....',
      '.....ppp...a',
      '...a..p..aba',
      '..aba.pp...b',
      '...b.pppp...',
      '.....p.pp...',
      '....p...p...',
      '............',
      '............',
    ],
    palette: { a: pal('el.water.foam'), b: pal('el.water.surface'), p: pal('bone.paper') },
  },
  stats: [{ stat: 'freezeSphere', layer: 'add', value: 1 }],
});

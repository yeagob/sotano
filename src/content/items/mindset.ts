import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'mindset',
  name: 'Growth Mindset',
  description: 'Believing you can grow lifts you higher: jump much higher.',
  effect: 'Jump height ×1.7. Copies add their bonuses: two copies give ×2.4, three ×3.1.',
  pools: { treasure: 1, boss: 1 },
  tags: ['sacral', 'mind', 'movement'],
  color: pal('path.mind.glow'),
  quality: 1,
  // Growth Mindset: the opening bud lifts a seed above two outstretched leaves.
  icon: {
    rows: [
      '............',
      '.....cc.....',
      '....cbbc....',
      '.....bb.....',
      '.bbb....ddd.',
      '.bddb..ddda.',
      '..dddbddaa..',
      '...aaddaa...',
      '.....da.....',
      '....bbbba...',
      '...bbbaaaa..',
      '............',
    ],
    palette: { a: pal('rock.f2.dark'), b: pal('path.emotion.glow'), c: pal('bone.paper'), d: pal('path.body.base') },
  },
  stats: [{ stat: 'jump', layer: 'mul', value: 1.7 }],
});

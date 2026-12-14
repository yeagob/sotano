import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'secondbrain',
  name: 'Second Brain',
  description: 'Let something else hold what you carry: carry one more block.',
  effect: 'Carry 1 more block. Reach +1 block.',
  inspiredBy: 'Building a Second Brain (Tiago Forte); external memory',
  pools: { treasure: 1 },
  tags: ['brow', 'mind', 'blocks'],
  color: pal('path.mind.glow'),
  quality: 3,
  icon: {
    rows: [
      '....gggg....',
      '...ggppgg...',
      '...ppggbb...',
      '...ppggbb...',
      '....ppbb....',
      '.ppp....ppp.',
      'pbbpp..ppbbp',
      'bdbbppppbbdb',
      'bdgbbppbbgdb',
      'bdgbbppbbgdb',
      '.dddbppbddd.',
      '....dbbd....',
    ],
    palette: { g: pal('chakra.brow.base'), p: pal('bone.paper'), b: pal('path.mind.base'), d: pal('path.mind.shadow') },
  },
  stats: [
    { stat: 'carry', layer: 'add', value: 1 },
    { stat: 'reach', layer: 'add', value: 1 },
  ],
});

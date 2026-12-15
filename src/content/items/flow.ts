import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'flow',
  name: 'Flow',
  description: 'Absorbed in the task, everything speeds up: move and cast faster.',
  effect: 'Movement speed +30%. Fire rate +0.5 per second.',
  inspiredBy: 'Flow (Mihaly Csikszentmihalyi)',
  pools: { treasure: 1, boss: 1 },
  tags: ['brow', 'body', 'movement'],
  color: pal('path.body.glow'),
  quality: 2,
  icon: {
    rows: [
      '.........g..',
      '.....ppp....',
      '...ppggpp..g',
      '..pggddgp...',
      '.pgddhhgp...',
      '.pggh..p....',
      '.hgddh...pg.',
      '..hgddhppgh.',
      'p..hgggggdh.',
      'gppphddddh..',
      'hggggghhh...',
      '.hhhhh......',
    ],
    palette: { g: pal('chakra.brow.base'), p: pal('bone.paper'), d: pal('path.mind.shadow'), h: pal('path.body.base') },
  },
  stats: [
    { stat: 'moveSpeed', layer: 'add', value: 0.3 },
    { stat: 'fireRate', layer: 'add', value: 0.5 },
  ],
});

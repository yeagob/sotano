import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'flow',
  name: "Let It Flow",
  description: "When we stop forcing things, every movement finds its rhythm.",
  effect: "Movement speed +30%. Jump height +15%.",
  pools: { treasure: 1, boss: 1 },
  stackable: false,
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
    { stat: 'jump', layer: 'mul', value: 1.15 },
  ],
});

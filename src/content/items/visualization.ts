import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'visualization',
  name: 'Visualization',
  description: 'See it before you do it: intentions fly further and faster.',
  effect: 'Straight flight ×1.6: intentions fly straight for longer. Shot speed +30%.',
  teaching: 'What you can see clearly in your mind, you can reach in the world. Picture your path before you walk it.',
  inspiredBy: 'Mental rehearsal in sports psychology',
  pools: { treasure: 1, boss: 1 },
  tags: ['brow', 'mind', 'intent'],
  color: pal('path.mind.glow'),
  quality: 1,
  icon: {
    rows: [
      '............',
      '......bbbb..',
      '....bbddddb.',
      '...bbd....db',
      '...bd...g..b',
      '.ggbgggggg.b',
      'ppppppppgggb',
      '...bd...g..b',
      '...bbd....db',
      '....bbddddb.',
      '......bbbb..',
      '............',
    ],
    palette: { b: pal('path.mind.base'), d: pal('path.mind.shadow'), g: pal('chakra.brow.base'), p: pal('bone.paper') },
  },
  stats: [
    { stat: 'range', layer: 'mul', value: 1.6 },
    { stat: 'shotSpeed', layer: 'add', value: 0.3 },
  ],
});

import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'senecaletters',
  name: 'Letters from a Stoic',
  description: 'Carry more and let go harder: three more blocks, double kick and throw.',
  effect: 'Carry 3 more blocks. Kicks and throws ×2. Reach +2 blocks. Each copy adds the same blocks and reach again; kicks and throws add up: ×3 with two copies.',
  inspiredBy: 'Seneca, Moral Letters to Lucilius (public domain)',
  pools: { treasure: 1, vault: 2 },
  tags: ['throat', 'will', 'body', 'blocks'],
  color: pal('path.will.glow'),
  quality: 4,
  icon: {
    rows: [
      '............',
      '........hh..',
      '.......hhp..',
      '......hhp...',
      '.hhhhhhhhhh.',
      '.pihhhhhhip.',
      '.hpihbbhiph.',
      '.hpibhbbiph.',
      '.hihbbbhhih.',
      '.phhhhhhhhp.',
      '..pppppppp..',
      '............',
    ],
    palette: { i: pal('ink.bevel'), b: pal('path.will.glow'), p: pal('chakra.throat.base'), h: pal('bone.paper') },
  },
  stats: [
    { stat: 'carry', layer: 'add', value: 3 },
    { stat: 'kick', layer: 'mul', value: 2 },
    { stat: 'throw', layer: 'mul', value: 2 },
    { stat: 'reach', layer: 'add', value: 2 },
  ],
});

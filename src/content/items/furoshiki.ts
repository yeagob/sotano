import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'furoshiki',
  name: 'Furoshiki',
  description: 'One cloth, folded with care, carries more than a bag.',
  effect: 'Carry 2 more things in your hand.',
  inspiredBy: 'Furoshiki, the Japanese wrapping cloth',
  pools: { treasure: 1 },
  tags: ['root', 'body', 'blocks'],
  color: pal('path.body.glow'),
  quality: 2,
  icon: {
    rows: [
      '............',
      '..cc....cc..',
      '..bcc..ccb..',
      '...bddddb...',
      '....abba....',
      '...ccddcc...',
      '..ccdccdcc..',
      '..ccbcccbb..',
      '.cccbcccbc..',
      '.bcccbbccc..',
      '..aaaaaaa...',
      '............',
    ],
    palette: { a: pal('mat.grass.outline'), b: pal('path.body.dark'), c: pal('path.body.base'), d: pal('bone.paper') },
  },
  stats: [{ stat: 'carry', layer: 'add', value: 2 }],
});

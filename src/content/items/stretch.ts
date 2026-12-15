import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'stretch',
  name: 'Stretch',
  description: 'Stretching is a good physical habit: a few minutes of it keep the body long, loose and ready. Reach a little further than your hands, and what you need on the floor comes closer when you open up.',
  effect: 'Keys, bombs and hearts on the floor within 3 blocks of you fly to you, when you could take them (a red heart only while you are hurt). Practices are not pulled. Counts toward the Root chakra.',
  inspiredBy: 'Yoga, and its stretching postures',
  pools: { treasure: 1 },
  tags: ['root', 'body', 'movement'],
  color: pal('path.body.glow'),
  quality: 1,
  icon: {
    rows: [
      '............',
      '........dc..',
      '.......dccb.',
      '........ba..',
      '.....dd.....',
      '....ddd.dd..',
      '...dddddd...',
      '..ccddddc...',
      '..cccccb....',
      '.ccbba......',
      '.cb.........',
      '............',
    ],
    palette: { a: pal('mat.grass.outline'), b: pal('path.body.dark'), c: pal('path.body.base'), d: pal('bone.paper') },
  },
  stats: [{ stat: 'magnet', layer: 'add', value: 3 }],
});

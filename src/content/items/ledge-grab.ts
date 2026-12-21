import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'ledge-grab',
  name: "Find a Handhold",
  description: "You don’t have to get there on your own. Dare to ask for help.",
  effect: "As you fall, you can catch a clear ledge within reach of your head. Move toward the ledge to pull yourself up or away to let go. A flat wall won’t catch you. Extra copies add nothing.",
  pools: { treasure: 1 }, // the treasure rooms' draw from generation 62, and the beams' branch's fixed gift (#891)
  tags: ['root', 'body'],
  quality: 2,
  color: pal('path.body.glow'),
  icon: {
    rows: [
      '............',
      '.....dd.d...',
      '...d.dd.d.d.',
      '..ddddddddd.',
      '.addaddadad.',
      '..ddaddad.d.',
      '....aaaaaaa.',
      '....bcccccc.',
      '....bbccccc.',
      '....bbaaaaa.',
      '....abccc...',
      '............',
    ],
    palette: { a: pal('mat.grass.outline'), b: pal('copper.dark'), c: pal('path.body.base'), d: pal('bone.paper') },
  },
  stats: [{ stat: 'ledgeGrab', layer: 'add', value: 1 }],
});

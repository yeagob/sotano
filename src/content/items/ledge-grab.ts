import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'ledge-grab',
  name: 'Ledge Grab',
  description: 'When you almost make the leap, the smallest hold can be enough.',
  effect: 'Catch a ledge when your head reaches its edge. Move toward it to climb, or away to let go.',
  inspiredBy: 'Platform games: ledge grabbing',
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

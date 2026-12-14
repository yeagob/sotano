import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'ledge-grab',
  name: 'Ledge Grab',
  description: 'When you almost make the leap, the smallest hold can be enough.',
  effect: 'Catch a ledge when your head reaches its edge. Move toward it to climb, or away to let go.',
  inspiredBy: 'Platform games: ledge grabbing',
  pools: { unlock: 1 }, // the beams' branch's fixed gift (#891); excluded from every random draw
  tags: ['root', 'body'],
  quality: 2,
  color: pal('path.body.glow'),
  icon: {
    rows: [
      '............',
      '............',
      '.....cc.....',
      '....bccddddd',
      '....bb.ddddd',
      '...bbb.ddddd',
      '...bbb.ddddd',
      '..bb.b.ddddd',
      '..bb...ddddd',
      '.......ddddd',
      '............',
      '............',
    ],
    palette: { b: pal('path.body.base'), c: pal('path.body.glow'), d: pal('path.body.dark') },
  },
  stats: [{ stat: 'ledgeGrab', layer: 'add', value: 1 }],
});

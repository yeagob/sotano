import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'double-jump',
  name: 'Double Lift',
  description: 'The air didn’t seem like something you could push off from until someone did it for the first time.',
  effect: 'You can jump once more in midair, twice as high as your first jump.',
  pools: { treasure: 1 },
  stackable: false,
  tags: ['root', 'body'],
  color: pal('path.body.glow'),
  quality: 3,
  icon: {
    rows: [
      '............',
      '.....dd.....',
      '....dddd....',
      '...dd..dd...',
      '..dd....dd..',
      '..db....bd..',
      '.....cc.....',
      '....cccc....',
      '...ccbbcc...',
      '..ccb..bcc..',
      '..ba....ab..',
      '............',
    ],
    palette: { a: pal('mat.grass.outline'), b: pal('path.body.dark'), c: pal('path.body.base'), d: pal('bone.paper') },
  },
  stats: [{ stat: 'airJumps', layer: 'add', value: 1 }],
});

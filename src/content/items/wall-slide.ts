import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'wall-slide',
  name: 'Yielding to the Wall',
  description: 'Meet resistance without fighting it. Lean into what is solid and let it hold you.',
  effect: 'While falling against a wall, lean into it to cling: you stick and stay there, free to shoot, until you jump. A cling never climbs. Jumping lets go: with Double Jump or Wall Jump it is that jump; without them you drop straight down.',
  inspiredBy: 'Yielding, a movement principle in tai chi',
  pools: { treasure: 1 }, // the treasure rooms' draw from generation 62, and the dry leaves' branch's fixed gift (#891)
  tags: ['root', 'body', 'movement'],
  color: pal('path.body.glow'),
  quality: 2,
  icon: {
    rows: [
      '............',
      '..dd........',
      '..dd...c....',
      '..dd..ccc...',
      '..dd...c....',
      '..dbbb......',
      '..dbbb..b...',
      '..dbbb..b...',
      '..dd...bbb..',
      '..dd....b...',
      '..dd........',
      '............',
    ],
    palette: { b: pal('path.body.base'), c: pal('path.body.glow'), d: pal('path.body.dark') },
  },
  stats: [{ stat: 'wallSlide', layer: 'add', value: 1 }],
});

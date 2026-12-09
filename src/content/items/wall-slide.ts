import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'wall-slide',
  name: 'Yielding to the Wall',
  description: 'Meet resistance without fighting it. Lean into what is solid and let it steady your descent.',
  effect: 'While falling against a wall, hold toward it to slide down at up to 3 blocks per second. Release or move away to fall normally. Does not grant or restore jumps.',
  inspiredBy: 'Yielding, a movement principle in tai chi',
  pools: { unlock: 1 },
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

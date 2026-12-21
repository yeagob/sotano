import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'furoshiki',
  name: "Take Responsibility",
  description: "We all make mistakes sometimes. Owning them is a sign of wisdom",
  effect: "Adds 3 inventory slots. Each further copy adds 2 more slots.",
  pools: { treasure: 1 },
  tags: ['root', 'body', 'blocks'],
  color: pal('path.body.glow'),
  quality: 2,
  icon: {
    rows: [
      '............',
      '......ddd...',
      '......dbd...',
      '....w.ddd...',
      '...wwwbcc...',
      '...wwwcc....',
      '....ccc.....',
      '....cbc.....',
      '...c.c......',
      '..cc..c.....',
      '..bb..bb....',
      '............',
    ],
    palette: { b: pal('path.body.dark'), c: pal('path.body.base'), d: pal('copper.hi'), w: pal('bone.paper') },
  },
  copyStats: [
    [{ stat: 'carry', layer: 'add', value: 3 }],
    [{ stat: 'carry', layer: 'add', value: 2 }],
  ],
  copyStatsRepeatLast: true,
});

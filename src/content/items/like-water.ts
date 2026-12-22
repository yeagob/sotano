import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

export const LIKE_WATER_SECONDS = 3;

export default defineItem({
  id: 'like-water',
  name: 'Channel Creativity',
  description: 'Creativity springs up when you give it room to flow.',
  effect: 'A positive intention that hits a block leaves running water on that face for 3 s, then it dries. Hitting that water again only restarts its 3 s. Every being in it moves at half speed.',
  pools: { sky: 1 },
  tags: ['crown', 'emotion', 'milagros', 'miracle'],
  color: pal('path.emotion.glow'),
  quality: 4,
  stackable: false,
  icon: {
    rows: [
      '............',
      '............',
      'hhhhhawhhhhh',
      'bbbsbawbbsbb',
      'ssbbbwabbsss',
      'bbbsbawbsbbb',
      'ssbbbawbbbss',
      'bbbsbwabsbbb',
      'bssbbwwbbssb',
      'waaaawpaaaaw',
      'wwwwwpwwwwww',
      '............',
    ],
    palette: { h: pal('mat.stone.hi'), b: pal('mat.stone.base'), s: pal('mat.stone.dark'), w: pal('el.water.surface'), a: pal('el.water.foam'), p: pal('bone.paper') },
  },
  hooks: [
    hook('intentHit', (e, api) => {
      if (e.kind !== 'block' || e.intent.polarity !== 'positive') return;
      api.tempWater(e.x + e.nx * 0.5, e.y + e.ny * 0.5, e.z + e.nz * 0.5, LIKE_WATER_SECONDS);
    }, { id: 'water', priority: 200 }),
  ],
});

import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

export default defineItem({
  id: 'constellation',
  name: 'Systemic Constellation',
  description: 'See the whole system and every part finds its place: projections materialise weaker and slower.',
  effect: 'Projections materialise with 30% less health and 15% slower.',
  inspiredBy: 'Family and systemic constellations (Bert Hellinger and later systemic practitioners)',
  pools: { treasure: 1 },
  tags: ['heart', 'emotion', 'mind'],
  color: pal('path.emotion.glow'),
  quality: 3,
  icon: {
    rows: [
      '............',
      '.......w....',
      '..w...www...',
      '.www..vwl...',
      '..wllv..l...',
      '...lw...l...',
      '...www..lw..',
      '...dwl..www.',
      '...vl.ll.wd.',
      '..wl..dvv...',
      '.www........',
      '............',
    ],
    palette: { d: pal('rock.f4.base'), v: pal('path.mind.base'), l: pal('path.mind.glow'), w: pal('bone.paper') },
  },
  hooks: [
    hook('enemySpawn', e => {
      e.hp *= 0.7;
      e.speed *= 0.85;
    }, { id: 'order', priority: 20 }),
  ],
});

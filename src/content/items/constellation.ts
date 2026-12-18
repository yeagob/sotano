import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

export default defineItem({
  id: 'constellation',
  name: 'Systemic Constellation',
  description: 'Take in the whole sky, and each star is part of a constellation, no longer just a point of light.',
  effect: 'Projections materialise with 30% less health and 15% slower.',
  pools: { treasure: 1 },
  stackable: false,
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

import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

export default defineItem({
  id: 'forgiveness',
  name: 'Forgiveness',
  description: 'Release what touches you: projections that hit you are hurt by it, and half the time you are not.',
  effect: 'Projections that touch you take 4 damage. Half of their contact hits on you are ignored. +1 heart container.',
  inspiredBy: 'A Course in Miracles (Helen Schucman): forgiveness as release; perception as a mirror',
  pools: { treasure: 1 },
  tags: ['heart', 'emotion'],
  color: pal('path.emotion.glow'),
  quality: 3,
  icon: {
    rows: [
      '............',
      '.w..w.......',
      '.ww.ww......',
      '.lwwlw..ww..',
      '..lwww.wwdw.',
      '...lwwwwww..',
      '...vlwwwl...',
      '...lwwwl....',
      '..wwvvl.....',
      '.ww..l......',
      '.l..........',
      '............',
    ],
    palette: { d: pal('rock.f4.base'), v: pal('path.mind.base'), l: pal('path.mind.glow'), w: pal('bone.paper') },
  },
  stats: [{ stat: 'maxHearts', layer: 'add', value: 1 }],
  hooks: [
    hook('contact', (e, api) => {
      // what touches you meets no resistance: it takes the blow, and often you don't
      e.toAttacker += 4;
      if (api.rng().chance(0.5)) e.toTarget = 0;
    }, { id: 'release', priority: 40, target: 'player' }),
  ],
});

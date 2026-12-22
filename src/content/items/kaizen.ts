import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'kaizen',
  name: 'Patience',
  description: 'A pause before acting doubles the force of the action.',
  effect: 'After 2 seconds without firing, your next shot releases up to 7 slightly spread intentions, concentrating the damage and size of 3 seconds of fire at your current rate. Extra copies add nothing.',
  pools: { treasure: 1 },
  tags: ['sacral', 'will', 'intent', 'mining'],
  color: pal('path.will.glow'),
  quality: 2,
  // A drawn bow holds its force until the arrow is released.
  icon: {
    rows: [
      '...GG.......',
      '..S..G......',
      '..S...G.....',
      '..S...G...R.',
      '.S.....G.R..',
      'SAAAAAAAAARR',
      '.S.....G.R..',
      '..S...G...R.',
      '..S...G.....',
      '..S..G......',
      '...GG.......',
      '............',
    ],
    palette: { G: pal('patience.bow'), S: pal('patience.string'), A: pal('patience.arrow'), R: pal('patience.ray') },
  },

});

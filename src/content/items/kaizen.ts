import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'kaizen',
  name: 'Patience',
  description: 'A pause before acting doubles the force of the action.',
  effect: 'After 2 seconds without firing, your next shot releases up to 7 slightly spread intentions, concentrating the damage and size of 3 seconds of fire at your current rate.',
  pools: { treasure: 1 },
  tags: ['sacral', 'will', 'intent', 'mining'],
  color: pal('path.will.glow'),
  quality: 2,
  // Kaizen: small steps catch a glint of light, one tread at a time.
  icon: {
    rows: [
      '............',
      '.........c..',
      '........cdc.',
      '.........c..',
      '........ccc.',
      '........bba.',
      '.....cccbba.',
      '.....bbaaaa.',
      '..cccbbaaaa.',
      '..bbbbbbbba.',
      '..bbaaaaaaa.',
      '............',
    ],
    palette: { a: pal('rock.f2.dark'), b: pal('path.emotion.glow'), c: pal('bone.paper'), d: pal('path.will.glow') },
  },

});

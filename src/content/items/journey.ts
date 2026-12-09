import { pal } from '../palette';
import { defineItem } from '../../items/types';

import { JOURNEY_ID } from '../../world/outer-landmark';

export default defineItem({
  id: JOURNEY_ID,
  name: 'Journey',
  description: 'The journey is the destination. Follow the wind as a traveler: let the dunes carry you and the road open with every step.',
  effect: 'Glide twice as fast over dry desert sand, with a trail of dust. Climb low sand steps without jumping. Going uphill at speed gives you a small hop off a dune crest.',
  inspiredBy: 'A nod to Journey (thatgamecompany), and to travel as a practice in attention.',
  pools: { secret: 1 }, // authored castle reward; the game's random pools exclude secret gifts
  rarity: 'unique', quality: 2, tags: ['root', 'body'], color: pal('path.body.glow'),
  icon: {
    rows: [
      '............',
      '........c...',
      '........bc..',
      '.......aba..',
      '......abba..',
      '.....abba...',
      '.....aaaa...',
      '....aa......',
      '...aaa..b...',
      '..aa..bb....',
      '.a..bb......',
      '............',
    ],
    palette: { a: pal('path.body.dark'), b: pal('path.body.base'), c: pal('path.body.glow') },
  },
  stats: [{ stat: 'sandTravel', layer: 'final', value: 1 }],
});

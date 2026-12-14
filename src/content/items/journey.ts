import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'journey',
  name: 'Journey',
  description: 'The journey is the destination. Follow the wind as a traveler: let the dunes carry you and the road open with every step.',
  effect: 'Glide twice as fast over dry desert sand or solid clouds in the Sky. Leave a dust or silver trail. Climb low natural steps without jumping and hop off a crest if you reach it at speed.',
  inspiredBy: 'A nod to Journey (thatgamecompany), and to travel as a practice in attention.',
  pools: { secret: 1 }, // authored castle reward; the game's random pools exclude secret gifts
  rarity: 'unique', quality: 2, tags: ['root', 'body'], color: pal('path.body.glow'),
  icon: {
    rows: [
      '............',
      '......d.....',
      '......dd....',
      '.....cddd...',
      '.....c.ddd..',
      '....cc.dddd.',
      '...ccc......',
      '..bbacccccc.',
      '....bbbbbb..',
      '.dd....aa...',
      '.....ddd....',
      '............',
    ],
    palette: { a: pal('mat.grass.outline'), b: pal('path.body.dark'), c: pal('path.body.base'), d: pal('bone.paper') },
  },
  stats: [{ stat: 'sandTravel', layer: 'final', value: 1 }],
});

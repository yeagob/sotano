import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'anxious-eating',
  name: "Anxious Eating",
  description: "Hurrying through a meal can weigh on your steps.",
  effect: "Movement speed ×0.9.",
  teaching: "Notice a smell, a colour, a taste. There is time to enjoy what is in front of you.",
  inspiredBy: 'The Roots · Santiago Dopazo (#810)',
  hideVisibleCredit: true,
  pools: { unlock: 1 },
  harmful: true,
  stackable: false,
  tags: ['sacral', 'emotion'],
  color: pal('path.emotion.glow'),
  quality: 0,
  icon: {
    rows: [
      '...c....c...',
      '..ca.c.ac...',
      '...acd..ab..',
      '..c..a.c....',
      '...a..a.....',
      'dddddddddddd',
      '.ccbbbbbbba.',
      '.bcccbbbbaa.',
      '..abbccbaa..',
      '...aaaaaa...',
      '....cbbc....',
      '............',
    ],
    palette: { a: pal('path.emotion.shadow'), b: pal('path.emotion.base'), c: pal('path.emotion.glow'), d: pal('bone.paper') },
  },
  stats: [
    { stat: 'moveSpeed', layer: 'mul', value: 0.9 },
  ],
});

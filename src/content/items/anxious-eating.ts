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
      '..b..b...b..',
      '.b..b...b...',
      '..b..b...b..',
      '.....aa.....',
      '...bbbbba...',
      '..bccddcba..',
      '.acccccccca.',
      '.bdddddddba.',
      '.acccccccca.',
      '..abbbbbaa..',
      '...aaaaaa...',
      '.......d....',
    ],
    palette: { a: pal('heart.black.base'), b: pal('copper.base'), c: pal('bone.dim'), d: pal('mat.youngleaf.hi') },
  },
  stats: [
    { stat: 'moveSpeed', layer: 'mul', value: 0.9 },
  ],
});

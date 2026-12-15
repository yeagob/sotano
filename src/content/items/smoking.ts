import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'smoking',
  name: "Smoking",
  description: "A curl of smoke takes the place of a breath.",
  effect: "Time underwater before running out of air ×0.8.",
  teaching: "Notice how the air feels as you breathe. Look for a place where it feels fresh.",
  inspiredBy: 'The Roots · Santiago Dopazo (#807)',
  hideVisibleCredit: true,
  pools: { unlock: 1 },
  harmful: true,
  stackable: false,
  tags: ['throat', 'body'],
  color: pal('path.body.glow'),
  quality: 0,
  icon: {
    rows: [
      '.....aa.....',
      '....ab......',
      '.....bc.....',
      '......ba....',
      '...a.aa.a...',
      '..db.aa.bd..',
      '.dcb.aa.bcd.',
      '.cbb.aa.bbc.',
      '.cbbabbaabb.',
      '.bbba..abba.',
      '.aba....aaa.',
      '............',
    ],
    palette: { a: pal('path.body.shadow'), b: pal('path.body.base'), c: pal('path.body.glow'), d: pal('bone.paper') },
  },
  stats: [
    { stat: 'breath', layer: 'mul', value: 0.8 },
  ],
});

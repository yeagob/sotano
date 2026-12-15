import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'consumerism',
  name: "Consumerism",
  description: "With your arms full, it is harder to build.",
  effect: "Block placement reach ×0.85 and throw speed ×0.85.",
  teaching: "Before taking one more thing, look at what your hands already hold. What would you like to put down?",
  inspiredBy: 'The Roots · Santiago Dopazo (#801)',
  hideVisibleCredit: true,
  pools: { unlock: 1 },
  harmful: true,
  stackable: false,
  tags: ['solar', 'will'],
  color: pal('path.will.glow'),
  quality: 0,
  icon: {
    rows: [
      '....ddd.....',
      '...db.bd....',
      '...c..bc....',
      '..dcccccbb..',
      '..cbcdbbaa..',
      '...bdb..dd..',
      '.ddcbb..cb..',
      'dbbbaaacccb.',
      'cdbbabbddcba',
      'cbbbacdcbbba',
      '.aaa.abbbba.',
      '......aaaa..',
    ],
    palette: { a: pal('path.will.shadow'), b: pal('path.will.base'), c: pal('path.will.glow'), d: pal('bone.paper') },
  },
  stats: [
    { stat: 'reach', layer: 'mul', value: 0.85 },
    { stat: 'throw', layer: 'mul', value: 0.85 },
  ],
});

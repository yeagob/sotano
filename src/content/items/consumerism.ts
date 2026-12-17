import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'consumerism',
  name: "Consumerism",
  description: "With your arms full, it is harder to build.",
  effect: "Carry one fewer block. Placement reach is reduced by 15% and throw speed by 15%.",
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
      '....bbb.....',
      '...bc..b....',
      '...c...bb...',
      '...c....bc..',
      '..ccccccccb.',
      '..cbbbbbc.ba',
      '..cbdabbc.ba',
      '..cbddabc.ba',
      '..cbadabc.ba',
      '..cbbdabc.ba',
      '..aaaaaaaaba',
      '.......d.aa.',
    ],
    palette: { a: pal('heart.black.base'), b: pal('bone.faded'), c: pal('bone.dim'), d: pal('mat.youngleaf.hi') },
  },
  stats: [
    { stat: 'carry', layer: 'add', value: -1 },
    { stat: 'reach', layer: 'mul', value: 0.85 },
    { stat: 'throw', layer: 'mul', value: 0.85 },
  ],
});

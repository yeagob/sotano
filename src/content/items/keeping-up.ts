import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'keeping-up',
  name: "Keeping Up Appearances",
  description: "A mask takes room in your heart.",
  effect: "Lose one heart container for this run, down to a minimum of one.",
  teaching: "When you feel you have to impress someone, try telling them one small, honest thing instead.",
  inspiredBy: 'The Roots · Santiago Dopazo (#804)',
  hideVisibleCredit: true,
  pools: { unlock: 1 },
  harmful: true,
  stackable: false,
  tags: ['heart', 'emotion'],
  color: pal('path.emotion.glow'),
  quality: 0,
  icon: {
    rows: [
      'ccc......ccc',
      'c...bbb....c',
      'c..bbbbb...c',
      '..bbccbbb...',
      '..bcacacb...',
      '..bcccccb...',
      '...bcacb....',
      '....ccc..d..',
      'c..bbdbb..dc',
      'c.bbbddbb..c',
      'cccabbdabccc',
      '......d.....',
    ],
    palette: { a: pal('heart.black.base'), b: pal('bone.faded'), c: pal('bone.dim'), d: pal('mat.youngleaf.hi') },
  },
  stats: [
    { stat: 'maxHearts', layer: 'add', value: -1 },
  ],
});

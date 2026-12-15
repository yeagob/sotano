import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'toxicity',
  name: "Toxicity",
  description: "A dark ring grows where warmth used to be.",
  effect: "Black heart aura (does not stack). Meals hurt instead of healing. Potions work, then deal half a heart of damage. This can be lethal.",
  teaching: "Sometimes a hard day spills over onto those around you. Pause and ask what needs care.",
  inspiredBy: 'The Roots · Santiago Dopazo (#805)',
  hideVisibleCredit: true,
  pools: { unlock: 1 },
  harmful: true,
  stackable: false,
  tags: ['sacral', 'emotion'],
  color: pal('path.emotion.glow'),
  quality: 1,
  icon: {
    rows: [
      '....bbbb....',
      '...acccca...',
      '....baab....',
      '...bdaadb...',
      '..bddddddb..',
      '.bdccccccdb.',
      '.bdcaacaadb.',
      '.bdcaacaadb.',
      '.bdccacccdb.',
      '.bddccccddb.',
      '.abdacaddba.',
      '..aaaaaaad..',
    ],
    palette: { a: pal('heart.black.base'), b: pal('bone.faded'), c: pal('bone.dim'), d: pal('mat.youngleaf.hi') },
  },
});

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
      '.....d......',
      '....dcb.....',
      '....cbba....',
      '...cbbba....',
      '..dcbaaba...',
      '.dcba..aba..',
      '.cba....ba..',
      '.cba.dd.aa..',
      '.acb.dcbba..',
      '..abcbbba...',
      '...aaaaa....',
      '............',
    ],
    palette: { a: pal('path.emotion.shadow'), b: pal('path.emotion.base'), c: pal('path.emotion.glow'), d: pal('bone.paper') },
  },
});

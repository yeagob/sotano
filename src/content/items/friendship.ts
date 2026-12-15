import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'friendship',
  name: "Friendship",
  description: "Two lights can share a path.",
  effect: "Befriend an ordinary projection to gain a companion. It echoes each ordinary shot with one third of its speed, Force and straight-line distance.",
  teaching: "A friend can make a hard task lighter just by being there.",
  inspiredBy: 'The Roots · Santiago Dopazo (#798)',
  hideVisibleCredit: true,
  pools: { unlock: 1 },
  rarity: 'special',
  companion: { speed: 1 / 3, force: 1 / 3, distance: 1 / 3 },
  stackable: false,
  tags: ['heart', 'emotion'],
  color: pal('path.emotion.glow'),
  quality: 2,
  icon: {
    rows: [
      '............',
      '..d......d..',
      '.dcd....dcd.',
      '.bbc.dd.cbb.',
      '..abccccba..',
      '...cdaadc...',
      '...cdccdc...',
      '....bccb....',
      '.....aa.....',
      '....c..c....',
      '...d....d...',
      '............',
    ],
    palette: { a: pal('path.emotion.shadow'), b: pal('path.emotion.base'), c: pal('path.emotion.glow'), d: pal('bone.paper') },
  },
});

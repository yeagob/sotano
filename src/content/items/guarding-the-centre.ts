import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'guarding-the-centre',
  name: 'Guarding the Centre',
  description: 'Keep still at the centre, and what moves around you slows to your pace.',
  effect: 'Every 3 s a sphere of stillness leaves you and grows to 4 blocks in 1.5 s. Each projection or sky creature it reaches is frozen for 3 s, unless it thawed less than 3 s ago. It never freezes you.',
  inspiredBy: 'The Secret of the Golden Flower (Chinese Taoist text): guarding the centre in stillness',
  pools: { sky: 1 },
  tags: ['crown', 'body'],
  color: pal('path.body.glow'),
  quality: 2,
  icon: {
    rows: [
      '............',
      '....gjjj....',
      '...j....g...',
      '..j..pp..g..',
      '.j..pjjg..g.',
      '.j..jggk..g.',
      '.j..gkkk..g.',
      '.g...kk...g.',
      '..g......g..',
      '...gg..gg...',
      '....gggg....',
      '............',
    ],
    palette: { g: pal('path.body.base'), j: pal('path.body.glow'), k: pal('path.body.shadow'), p: pal('bone.paper') },
  },
  stats: [{ stat: 'freezeSphere', layer: 'add', value: 1 }],
});

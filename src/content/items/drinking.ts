import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'drinking',
  name: "Drinking",
  description: "A wavering horizon is hard to follow.",
  effect: "Straight flight ×0.85. Your intentions start falling sooner.",
  teaching: "If the ground feels unsteady, pause. A trusted hand can help you find your balance.",
  inspiredBy: 'The Roots · Santiago Dopazo (#808)',
  hideVisibleCredit: true,
  pools: { unlock: 1 },
  harmful: true,
  stackable: false,
  tags: ['brow', 'mind'],
  color: pal('path.mind.glow'),
  quality: 0,
  icon: {
    rows: [
      '............',
      '.......d....',
      '...bb.dc....',
      '..cddcbb....',
      '.db.aca...cd',
      'ab...bb..dca',
      '.....bcdbc..',
      '...aaabb.a..',
      '..bb..aa..a.',
      '.c....ab....',
      '......aa....',
      '............',
    ],
    palette: { a: pal('path.mind.shadow'), b: pal('path.mind.base'), c: pal('path.mind.glow'), d: pal('bone.paper') },
  },
  stats: [
    { stat: 'range', layer: 'mul', value: 0.85 },
  ],
});

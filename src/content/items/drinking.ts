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
      '..cccccccc..',
      '..ca....ba..',
      '..cb....ba..',
      '..cbbbbbba..',
      '..cdddddda..',
      '..bcddddba..',
      '...bcddba...',
      '....abba....',
      '.....cb.....',
      '.....cb.....',
      '....acca....',
      '...cbbbbb...',
    ],
    palette: { a: pal('rock.f3.base'), b: pal('bone.faded'), c: pal('bone.dim'), d: pal('ego.iron.edge') },
  },
  stats: [
    { stat: 'range', layer: 'mul', value: 0.85 },
  ],
});

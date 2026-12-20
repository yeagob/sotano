import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'drinking',
  name: "Drinking Alcohol",
  description: "A wavering horizon is hard to follow.",
  effect: "Straight flight ×0.70. Your intentions start falling sooner.",
  teaching: "Alcohol can make it easier for a while to talk, dance, or stop thinking about what’s bothering you. But the relief passes, what was underneath is still there, and your body pays a price too. Ask yourself what you’re looking for in that drink: there may be another way to loosen up or feel at ease.",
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
    { stat: 'range', layer: 'mul', value: 0.70 },
  ],
});

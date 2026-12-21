import { pal } from '../palette';
import { defineItem } from '../../items/types';
import { amt, stackOf, stackOnDrink } from './stacking';

export default defineItem({
  id: 'spagyric',
  name: 'Spagyric Art',
  description: 'Separate, purify and join again: a medicine made from the whole of the plant, sparks and all.',
  effect: 'Every potion you drink: fire rate +0.12 per second, up to 6 times (starts at 1). Each copy keeps its own count, so two copies give twice as much per potion.',
  pools: { treasure: 0.5 },
  tags: ['solar', 'will', 'potion', 'nourish'],
  color: pal('path.will.glow'),
  quality: 1,
  icon: {
    rows: [
      '........ppp.',
      '.pppp..ppps.',
      '..pppp.pp...',
      '...ssp.p....',
      '....wwww....',
      '....w..s....',
      '...w....s...',
      '..w...gggs..',
      '..wggggggs..',
      '..wgwwgggs..',
      '...ssssss...',
      '............',
    ],
    palette: { s: pal('ink.ash'), w: pal('bone.paper'), p: pal('path.body.base'), g: pal('el.fire.hi') },
  },
  stack: stackOf(6, [{ stat: 'fireRate', layer: 'add', value: 0.12 }]),
  hooks: [stackOnDrink('potion', n => ({ value: amt(n, 0.12) }))],
  messages: { stack: 'Spagyric Art ×{n}: fire rate +{value} per second' },
  onGain: api => { api.addStack(1); },
});

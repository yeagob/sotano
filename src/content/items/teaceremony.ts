import { pal } from '../palette';
import { defineItem } from '../../items/types';
import { pct, stackOf, stackOnDrink } from './stacking';

export default defineItem({
  id: 'teaceremony',
  name: 'Tea Ceremony',
  description: 'Making tea slowly, with every movement attended to, turns a drink into a practice of presence.',
  effect: 'Every potion you drink: move speed +5%, up to 6 times (starts at 1). Each copy keeps its own count, so two copies give twice as much per potion.',
  pools: { treasure: 0.5 },
  tags: ['crown', 'mind', 'potion', 'nourish'],
  color: pal('path.mind.glow'),
  quality: 1,
  icon: {
    rows: [
      '.....l......',
      '....l.......',
      '....ll..ggg.',
      '.....l.gpg..',
      '......ggg...',
      '.pppppppp...',
      '.pllllllppp.',
      '.pllllldl.p.',
      '..lllldlpp..',
      '...ddd......',
      '.ppppppppp..',
      '............',
    ],
    palette: { d: pal('path.mind.shadow'), g: pal('path.body.base'), l: pal('path.mind.glow'), p: pal('bone.paper') },
  },
  stack: stackOf(6, [{ stat: 'moveSpeed', layer: 'add', value: 0.05 }]),
  hooks: [stackOnDrink('potion', n => ({ value: pct(n, 0.05) }))],
  messages: { stack: 'Tea Ceremony ×{n}: move speed +{value}%' },
  onGain: api => { api.addStack(1); },
});

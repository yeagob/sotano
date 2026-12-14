import { pal } from '../palette';
import { defineItem } from '../../items/types';
import { pct, stackOf, stackOnDrink } from './stacking';

export default defineItem({
  id: 'harahachibu',
  name: 'Hara Hachi Bu',
  description: 'Stop when you are about eight parts full out of ten, and keep the rest for tomorrow.',
  effect: 'Every meal you eat: jump +6%, up to 6 times (starts at 1).',
  inspiredBy: 'Hara hachi bu, the Okinawan habit of eating until 80% full',
  pools: { treasure: 0.5 },
  tags: ['root', 'body', 'meal', 'nourish'],
  color: pal('path.body.glow'),
  quality: 1,
  icon: {
    rows: [
      '............',
      '.....dd.....',
      '....dddd....',
      '...ddcdd....',
      '...dddd.....',
      '..ddcdd.....',
      '..dddaadd...',
      '..ddaaaadd..',
      '.dddaaaadd..',
      '.bccaaaacc..',
      '..bbaaaabb..',
      '............',
    ],
    palette: { a: pal('mat.grass.outline'), b: pal('path.body.dark'), c: pal('path.body.base'), d: pal('bone.paper') },
  },
  stack: stackOf(6, [{ stat: 'jump', layer: 'add', value: 0.06 }]),
  hooks: [stackOnDrink('meal', n => ({ value: pct(n, 0.06) }))],
  messages: { stack: 'Hara Hachi Bu ×{n}: jump +{value}%' },
  onGain: api => { api.addStack(1); },
});

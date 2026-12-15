import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

export default defineItem({
  id: 'omens',
  name: 'Follow the Omens',
  description: 'The world speaks to those who listen: more luck, and every cleared room leaves something behind.',
  effect: 'Luck +1. Every cleared room leaves a heart, bomb or key.',
  inspiredBy: 'The Alchemist (Paulo Coelho): omens and the personal legend',
  pools: { treasure: 1 },
  tags: ['heart', 'mind', 'emotion'],
  color: pal('path.mind.glow'),
  quality: 2,
  icon: {
    rows: [
      '............',
      '.....ll.....',
      '..lllldllw..',
      '..wwwwwwwww.',
      '..vvvvdvvw..',
      '.....ll.....',
      '..vvvldvv...',
      '.vvvvvvvv...',
      '..vvvlldd...',
      '.....lv.....',
      '....vvdv....',
      '............',
    ],
    palette: { d: pal('rock.f4.base'), v: pal('path.mind.base'), l: pal('path.mind.glow'), w: pal('bone.paper') },
  },
  stats: [{ stat: 'luck', layer: 'add', value: 1 }],
  hooks: [
    hook('roomClear', (e, api) => {
      if (!e.drops.length) e.drops.push(api.rng().pick(['heart', 'bomb', 'key'] as const));
    }, { id: 'sign', priority: 50 }),
  ],
});

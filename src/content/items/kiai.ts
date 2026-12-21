import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'kiai',
  stackable: false,
  name: 'Remember Breathing',
  description: "Feeling the air as you breathe is being here, being in the now.",
  effect: "Replaces your intentions with a charged beam: fire rate shortens its charge time, and straight flight lengthens its duration. It ticks ten times a second, with twice the mining power and normal force on contact. With positive polarity, it has the same effects as positive intentions.",
  // never drawn: the dimension gives it, by id, when its post-it of marks is complete (owner, 2026-11-28; game.ts leaveDimension)
  rarity: 'unique',
  pools: { secret: 1 },
  tags: ['throat', 'will', 'weapon'],
  color: pal('path.will.glow'),
  quality: 4,
  icon: {
    rows: [
      '............',
      '...ppp......',
      '..p..hp.....',
      '....bhp.....',
      '..bbbpi.bbb.',
      '.piphhhhhhh.',
      '.phhphhhhhh.',
      '..bbbpi.bbb.',
      '....bhp.....',
      '..p..hp.....',
      '...ppp......',
      '............',
    ],
    palette: { i: pal('ink.bevel'), b: pal('path.will.glow'), p: pal('chakra.throat.base'), h: pal('light.core') },
  },
  weapon: { id: 'beam', priority: 10 },
});

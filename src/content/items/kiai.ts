import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'kiai',
  name: 'Remember Breathing',
  description: 'Conscious breathing is the most important thing you can do. Gather your breath, hold it, and let it all out at once: nothing in its way stays standing.',
  effect: 'Replaces your intentions with a charged beam: charge time falls with fire rate; straight flight lengthens its duration. It ticks ten times a second, with twice the mining and normal force or healing on contact. Bilateral gives two beams, multiple-shot effects up to three; intention effects such as homing and rebounds apply too.',
  // never drawn: the dimension gives it, by id, when its post-it of marks is complete (owner, 2026-11-28; game.ts leaveDimension)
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

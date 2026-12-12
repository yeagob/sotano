import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

export const KUNDALINI_AURA = 3;

export default defineItem({
  id: 'kundalini',
  name: 'Kundalini Serpent',
  description: 'The serpent sleeps coiled at the base of the spine. When every centre of the body has opened once, it wakes and climbs through all seven, and everything you are rises a little with it.',
  effect: 'Force, fire rate, shot speed, straight flight, mining, speed, jump, kick, throw, invulnerability, breath, bomb radius and bomb damage ×1.1. Luck +1, reach +1 and one more heart container. Your positive intentions carry an aura 3 times their size: they take the blocks they touch, add their armour to their force and warm the projections they touch. It counts as one practice for each chakra. Once all seven chakras have been opened it falls in front of the chakra map, and waits there at the start of every run.',
  inspiredBy: 'Kundalini, the coiled energy of the yogic and tantric traditions',
  pools: { unlock: 1 },
  tags: ['root'],
  color: pal('bone.paper'),
  quality: 4,
  icon: {
    rows: [
      '.....aaa....',
      '....abdba...',
      '.....aba.c..',
      '......ab....',
      '.....ab.....',
      '....ab......',
      '....ab......',
      '.....ab.....',
      '......ab....',
      '..aaaaaba...',
      '.abbbbbbba..',
      '..aaaaaaa...',
    ],
    palette: { a: pal('path.milagros.dark'), b: pal('path.milagros.glow'), c: pal('chakra.brow.base'), d: pal('bone.paper') },
  },
  stats: [
    { stat: 'damage', layer: 'mul', value: 1.1 },
    { stat: 'fireRate', layer: 'mul', value: 1.1 },
    { stat: 'shotSpeed', layer: 'mul', value: 1.1 },
    { stat: 'range', layer: 'mul', value: 1.1 },
    { stat: 'mining', layer: 'mul', value: 1.1 },
    { stat: 'moveSpeed', layer: 'mul', value: 1.1 },
    { stat: 'jump', layer: 'mul', value: 1.1 },
    { stat: 'kick', layer: 'mul', value: 1.1 },
    { stat: 'throw', layer: 'mul', value: 1.1 },
    { stat: 'invuln', layer: 'mul', value: 1.1 },
    { stat: 'breath', layer: 'mul', value: 1.1 },
    { stat: 'bombRadius', layer: 'mul', value: 1.1 },
    { stat: 'bombDamage', layer: 'mul', value: 1.1 },
    { stat: 'luck', layer: 'add', value: 1 },
    { stat: 'reach', layer: 'add', value: 1 },
    { stat: 'maxHearts', layer: 'add', value: 1 },
  ],
  hooks: [hook('fire', e => { if (e.intent.polarity === 'positive') e.intent.absorb = KUNDALINI_AURA; }, { id: 'aura', priority: 30 })],
});

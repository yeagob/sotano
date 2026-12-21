import { pal } from '../palette';
import { defineItem } from '../../items/types';
import { ordinaryStatBonus } from './ordinary-stat-bonus';

export default defineItem({
  id: 'kundalini',
  stackable: false,
  name: 'Kundalini Serpent',
  description: "What sleeps at the root wakes when every part of you has been met.",
  effect: "Improves all your stats by 10%. Adds 1 luck, 1 block of building reach and 1 heart container. Counts as one practice for each chakra. Once all seven chakras are open, it appears in front of the chakra map at the start of every run.",
  pools: { unlock: 1 },
  tags: ['root'],
  color: pal('bone.paper'),
  rarity: 'special', quality: 4,
  icon: {
    rows: [
      '............',
      '...ccc...d..',
      '..cdcac.ddd.',
      '..cbbbc..d..',
      '.....cc.....',
      '....cc......',
      '...cb..bbb..',
      '...bc.bcccb.',
      '..c.bcba..c.',
      '.cb..abbcc..',
      '..bcccccba..',
      '............',
    ],
    palette: { a: pal('mat.leaf.outline'), b: pal('path.milagros.glow'), c: pal('path.body.glow'), d: pal('bone.paper') },
  },
  stats: [
    ...ordinaryStatBonus(1.1),
    { stat: 'luck', layer: 'add', value: 1 },
    { stat: 'reach', layer: 'add', value: 1 },
    { stat: 'maxHearts', layer: 'add', value: 1 },
  ],
});

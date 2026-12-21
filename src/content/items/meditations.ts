import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'meditations',
  name: 'Daily Meditation',
  description: 'Sitting with yourself every day. Every intention lands with enormous weight.',
  effect: 'Force ×3, then +2. The strongest force boost in the game. Copies add their bonuses: two copies give Force ×5, then +4.',
  inspiredBy: 'Santiago Dopazo, on daily meditation; the Eastern meditation traditions',
  pools: { treasure: 1, vault: 2 },
  tags: ['crown', 'will', 'mind', 'intent'],
  color: pal('path.will.glow'),
  quality: 4,
  icon: {
    rows: [
      '............',
      '.....pp.....',
      '..p.pppp.p..',
      '.....pp.....',
      '............',
      '....luul....',
      '...llluuu...',
      '..ll.uu.uu..',
      '.pplluuuupp.',
      '.llluuuuuui.',
      '...iiiiii...',
      '............',
    ],
    palette: { i: pal('path.will.shadow'), l: pal('path.mind.glow'), p: pal('bone.paper'), u: pal('path.will.glow') },
  },
  stats: [
    { stat: 'damage', layer: 'mul', value: 3 },
    { stat: 'damage', layer: 'add', value: 2 },
  ],
});

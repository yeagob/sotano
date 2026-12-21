import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'manthinketh',
  name: 'Manifest',
  description: 'Our intentions transform reality. We are instances of God.',
  effect: 'Digging ×4 and strength ×1.5. Shot speed +50% and intentions drop by half = they travel twice as far. Copies add their bonuses and the drop keeps halving: two copies give digging ×7, strength ×2, shot speed +100% and a quarter of the drop.',
  pools: { treasure: 1, vault: 2 },
  tags: ['brow', 'mind', 'mining'],
  color: pal('path.mind.glow'),
  quality: 4,
  icon: {
    rows: [
      '.......gggg.',
      '.ppg..gggg..',
      '..ggg.gb....',
      '...bggb.....',
      '.....g......',
      '.ppppgppppp.',
      '.pbbgbdbbbd.',
      '.pbbggbbbbd.',
      '.pbbbdggbbd.',
      '.pbbbdgbbbd.',
      '.pbbbgdbbbd.',
      '.ddddgddddd.',
    ],
    palette: { g: pal('chakra.brow.base'), p: pal('bone.paper'), b: pal('path.mind.base'), d: pal('path.mind.shadow') },
  },
  stats: [
    { stat: 'mining', layer: 'mul', value: 4 },
    { stat: 'damage', layer: 'mul', value: 1.5 },
    { stat: 'shotSpeed', layer: 'add', value: 0.5 },
    { stat: 'gravity', layer: 'mul', value: 0.5 },
  ],
});

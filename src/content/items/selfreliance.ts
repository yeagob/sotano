import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'selfreliance',
  name: 'Self-Reliance',
  description: 'Trust yourself: intentions pour out twice as fast and hit harder.',
  effect: 'Fire rate ×2. Force +1.5. Copies add their bonuses: two copies give fire rate ×3 and Force +3.',
  inspiredBy: 'Ralph Waldo Emerson, Self-Reliance (public domain)',
  pools: { treasure: 1, vault: 2 },
  tags: ['sacral', 'will', 'intent'],
  color: pal('path.will.glow'),
  quality: 4,
  // Self-Reliance: a pair of sparks in quick succession.
  icon: {
    rows: [
      '............',
      '...cc.......',
      '..ccdb......',
      '..cddb..cc..',
      '..bbb..ccdb.',
      '..bb...cddb.',
      '.bb....bbb..',
      '.b....bbb...',
      '....bbb.....',
      '...bba......',
      '..aa........',
      '............',
    ],
    palette: { a: pal('rock.f2.dark'), b: pal('path.emotion.glow'), c: pal('bone.paper'), d: pal('path.will.glow') },
  },
  stats: [
    { stat: 'fireRate', layer: 'mul', value: 2 },
    { stat: 'damage', layer: 'add', value: 1.5 },
  ],
});

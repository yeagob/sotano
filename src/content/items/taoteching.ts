import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

export default defineItem({
  id: 'taoteching',
  name: 'Tao Te Ching',
  description: 'The softest thing overcomes the hardest: intentions flow through five blocks of any kind.',
  effect: 'Intentions pass through up to 5 blocks of ANY tier (even obsidian), damaging every block they cross, and keep flying. Mining ×1.5. Each copy lets intentions pass through 5 more blocks; two copies give 10 blocks and mining ×2.',
  inspiredBy: 'Lao Tzu, Tao Te Ching (public domain)',
  pools: { treasure: 1, vault: 2 },
  tags: ['crown', 'mind', 'emotion', 'intent', 'mining'],
  color: pal('path.mind.glow'),
  quality: 4,
  icon: {
    rows: [
      '............',
      '.....aa.....',
      '...aaaww....',
      '..aw....wa..',
      '.aw..ss..wa.',
      '.aw.ssss.wa.',
      '.aw.ssst.wa.',
      '..w.tttt.aw.',
      '..aw....aw..',
      '...aw..aw...',
      '....aaaw....',
      '......ww....',
    ],
    palette: { a: pal('el.water.foam'), s: pal('mat.stone.hi'), t: pal('mat.stone.outline'), w: pal('el.water.surface') },
  },
  stats: [
    { stat: 'mining', layer: 'mul', value: 1.5 },
  ],
  hooks: [
    hook('fire', e => {
      e.intent.phase += 5;
      e.intent.color = pal('bone.paper');
    }, { id: 'flow-through', priority: 10 }),
  ],
});

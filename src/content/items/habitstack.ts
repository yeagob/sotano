import { pal } from '../palette';
import { mat, sameMaterial } from '../materials';
import { defineItem, hook } from '../../items/types';

export const NEIGHBOURS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

/** Who breaks blocks on behalf of Chain Reaction (used to stop it from chaining itself). */
export const CHAIN_SOURCE = 'chain';

export default defineItem({
  id: 'habitstack',
  name: 'Habit Stacking',
  description: 'One change triggers the next: breaking a block damages its same-material neighbours.',
  effect: 'When you break a block, its same-material neighbours take 60% of their HP as damage.',
  inspiredBy: 'Habit stacking (Atomic Habits, James Clear; Tiny Habits, BJ Fogg)',
  pools: { treasure: 1 },
  tags: ['sacral', 'will', 'blocks'],
  color: pal('path.will.glow'),
  quality: 3,
  // Habit Stacking: each falling domino sets the next one in motion.
  icon: {
    rows: [
      '............',
      '.......cccc.',
      '.......cacb.',
      '.......ccab.',
      '.ccc...cccb.',
      '.cac...aaaa.',
      '..ccc..dddb.',
      '..bbb..dadb.',
      '...bab.dddb.',
      '...bbbcddbb.',
      '......aaaaa.',
      '............',
    ],
    palette: { a: pal('rock.f2.dark'), b: pal('path.emotion.glow'), c: pal('bone.paper'), d: pal('path.will.glow') },
  },
  hooks: [
    hook('blockBreak', (e, api) => {
      if (e.source === CHAIN_SOURCE) return; // chain damage does not chain again
      const m = e.material;
      for (const [dx, dy, dz] of NEIGHBOURS) {
        const x = e.x + dx, y = e.y + dy, z = e.z + dz;
        // deferred: runs after this break finishes, within the per-frame budget
        api.defer(() => {
          if (sameMaterial(api.materialAt(x, y, z), m)) api.damageBlock(x, y, z, mat(m).hp * 0.6, 'crush', CHAIN_SOURCE);
        });
      }
    }, { id: 'spread', priority: 200 }),
  ],
});

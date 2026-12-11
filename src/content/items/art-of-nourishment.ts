import { pal } from '../palette';
import { defineItem } from '../../items/types';

export const NOURISHMENT_ITEM = 'art-of-nourishment';
/** The achievement that opens the book for good (issue #379): Every Way Out, which lays Walk Slowly. */
export const NOURISHMENT_ACHIEVEMENT = 'tree.branches.all';
/** The guardian whose win opens the book for good (issue #379): the Panda, the first sky floor's. Won, never defeated. */
export const NOURISHMENT_GUARDIAN = 'panda';

// A clothbound book with a stamped seedling, distinct from the flask-shaped Roots recipe book.
export default defineItem({
  id: NOURISHMENT_ITEM,
  name: 'The Art of Nourishment',
  description: 'Learning what nourishes you is a practice in itself.',
  effect: 'Opens a recipe book for potions made exclusively from plant and mineral ingredients.',
  inspiredBy: 'The everyday practice of learning what nourishes you',
  pools: { treasure: 1 },
  runtimeLootOnly: true,
  tags: ['throat', 'mind', 'potion'],
  color: pal('path.mind.glow'),
  quality: 1,
  icon: {
    rows: [
      '............',
      '......ddd...',
      '....ddbbd...',
      '..ddbbgbd...',
      '.dbbbggbd...',
      '.dbgggbbd...',
      '.dbbgbbd....',
      '.dbbbddp....',
      '.dbddppd....',
      '.ddppdd.....',
      '..ddd.......',
      '............',
    ],
    palette: { d: pal('mat.rootbark.outline'), b: pal('mat.rootbark.hi'), g: pal('mat.youngleaf.hi'), p: pal('bone.paper') },
  },
});

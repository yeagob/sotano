import { pal } from '../palette';
import { defineItem } from '../../items/types';

/** The item id of the Book of Secrets: its discovered record opens the Recipe Book for good (issue #379). */
export const SECRETS_ITEM = 'bookofsecrets';

// The Book of Secrets: the Renaissance "books of secrets" were the recipe books of their day, remedies, meals and
// small arts written down so they would not be lost. Held, it opens the Recipe Book (src/game/recipe-book.ts): every
// brew of the alembic, every meal of the kitchen, and what each presence takes. Behaviour is the `recipes` stat, read
// by the game when the book's key or tab is used; the control is the `recipes` action (src/input/bindings.ts).
// The Roots lay it on a pedestal from mastery level 30 (FIXED_PRACTICES, src/content/tables/roots-mastery.ts).
export default defineItem({
  id: 'bookofsecrets',
  name: 'The Roots Recipe Book',
  description: 'What you learn below is worth writing down. A book of secrets keeps the remedies, the meals and the small arts in one place, so nothing you found has to be found twice.',
  effect: 'Opens the Recipe Book (J, D-pad Down, or its tab in the menu): potion recipes that use parts, meals, and what each presence takes.',
  inspiredBy: 'The Renaissance books of secrets (Alessio Piemontese, Secreti, 1555)',
  pools: { roots: 1 },
  stackable: false,
  tags: ['throat', 'mind', 'potion'],
  color: pal('path.mind.glow'),
  quality: 1,
  icon: {
    rows: [
      '............',
      '.....pppp...',
      '......hh....',
      '.....h..h...',
      '....h.hh.h..',
      '....hbbbbh..',
      '.....hhhh...',
      '..bbbbbbbbb.',
      '.bhhhhhbbip.',
      '.bpppppbpip.',
      '..bbbbbbibb.',
      '............',
    ],
    palette: { i: pal('ink.bevel'), b: pal('path.mind.base'), p: pal('chakra.throat.base'), h: pal('bone.paper') },
  },
  stats: [{ stat: 'recipes', layer: 'add', value: 1 }],
});

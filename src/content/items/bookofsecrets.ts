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
  effect: 'Opens recipes for potions made with parts of beings, meals, and what each presence takes. Find them in the Recipes tab of the Practices menu (J or D-pad Down).',
  pools: { roots: 1 },
  stackable: false,
  tags: ['throat', 'mind', 'potion'],
  color: pal('path.mind.glow'),
  quality: 1,
  icon: {
    rows: [
      '................................................',
      '................................................',
      '................................................',
      '................................................',
      '.............................aaaaaaaa...........',
      '.............................affffffaa..........',
      '.............................affffffaa..........',
      '.............................aaaaaaaaa..........',
      '.............................aaccccaaa..........',
      '..............................acccca............',
      '..............................achhha............',
      '..............................achhha............',
      '..............................achhha............',
      '..............................achhha............',
      '.............................acchhhca...........',
      '.............................achhhhca...........',
      '............................acchhhhhca..........',
      '...........................acchhhhhhcca.........',
      '..........................acchhhhhhhhcca........',
      '.....................aaa..achhhhhhhhhhca........',
      '.................aaaaeeeaacchllhhhhhhhhca.......',
      '.............aaaaeeeeeeeacchhlhhhhhhhhhcca......',
      '.........aaaaeeeeeejjjjacchhllbhhhhhhhhbca......',
      '.....aaaaeeeeeeeeejjjjjaccbblbbbbccccbbbcca.....',
      '...aaeeeeeeeeeeeejjjeeaccbbllbbbbbbbbbbbcca.....',
      '...aaeeeeeeeeeeejjjjeeaccbbbbbbbbbbbbbbbbca.....',
      '...adgeeeeeeeeejjjeejjacbbbbbbbbbbbbbbbbbca.....',
      '...addggeeeeeejjjeeeeeaccbbbbbbbbbbbbbbbcca.....',
      '...adddajjjjjjjjeeeeeeeaccbbbbbbbbbbbbbccca.....',
      '...addddjggeeeejeeeggggaacccccccccccccccaa......',
      '...adddddaeggeejgggeaaaddaaaaaaaaaaaaaaa........',
      '...addddddaeeggjeaaadddddddaaaakaa..............',
      '...addaddddaeeaaadddddddaaakkiikaa..............',
      '...addaaadddaadddddddaaakkiiikkkaa..............',
      '...addakkadddddddaaaakiiiikkkkkkaa..............',
      '...addakkkaaddaaakkiiikkkkkkkkkaaa..............',
      '...addakkkkkaakkiiikkkkkkkkkaaadda..............',
      '....adakkkkkkkiikkkkkkkkaaaaddddaa..............',
      '.....aaaakkkkkkkkkkkkaaaddddaaaa................',
      '.......adakkkkkkkkaaaddddaaa....................',
      '........adaakkaaaadddaaaa.......................',
      '.........aadaaddddaaa...........................',
      '...........addaaaa..............................',
      '............aa..................................',
      '................................................',
      '................................................',
      '................................................',
      '................................................',
    ],
    palette: { 'a': 0x211d32, 'b': 0x40baab, 'c': 0x52759c, 'd': 0x5b487d, 'e': 0x7e69ac, 'f': 0xa35f38, 'g': 0xb5a2ef, 'h': 0xbcf3ed, 'i': 0xd58c69, 'j': 0xffdb70, 'k': 0xffefc7, 'l': 0xfffbec },
  },
  stats: [{ stat: 'recipes', layer: 'add', value: 1 }],
});

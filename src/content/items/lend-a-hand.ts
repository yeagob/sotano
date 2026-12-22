import { pal } from '../palette';
import { defineItem } from '../../items/types';

// Tender la mano (Lend a Hand, issue #1076, docs/design/not-built/practices/LEND-A-HAND.md): helping others is helping
// yourself, so the practice is a hand that reaches out, a grappling hook on the right button. The verb is core behaviour
// behind the `grapple` stat: the rope is src/physics/grapple.ts, the button's rule `rightButtonVerb`
// (src/input/context-button.ts), the rope's drawing src/render/grapple-rope.ts. Handed out by id only: the ball at the end
// of the giant tree's first branch (the sideways movers, BRANCH_PRACTICES). The icon is PROVISIONAL until the gallery gate.
export default defineItem({
  id: 'lend-a-hand',
  name: 'Lend a Hand',
  description: 'Helping others is helping yourself. Reach out, and the hand you offer is the one that pulls you up.',
  // the 14 is HOOK_RANGE (src/physics/grapple.ts; tests/lend-a-hand.test.ts checks they agree)
  effect: 'Right click (LT; the use button on touch) when you are not placing a block throws a hook up to 14 blocks along your aim. Hold to reel in, let go to swing, tap to cut the rope. Jump to let go with a normal jump; dashing also releases the rope. A block in hand with something in reach still places.',
  pools: { unlock: 1 }, // handed out by id only: the giant tree's sideways branch (#1076), never drawn, so no seed moves
  stackable: false,
  tags: ['root', 'body', 'movement'],
  color: pal('path.body.glow'),
  quality: 3,
  icon: {
    rows: [
      '................................................',
      '................................................',
      '....aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa....',
      '....aggggggggggggaggggggggggggagggggggggggga....',
      '....ageeeeeeeeeeeageeeeeeeeeeeageeeeeeeeeeea....',
      '....ageeeeeeeeeeeageeeeeeeeeeeageeeeeeeeeeea....',
      '....ageeeeeeeeeeeageeeeeeeeeeeageeeeeeeeeeea....',
      '....ageeeeeeeeeeeageeeeeeeeeeeageeeeeeeeeeea....',
      '....ageeeeeeeeeeeageeeeeeeeeeeageeeeeeeeeeea....',
      '....ageeeeeeeeeeeageeeeeeeeeeeageeeeeeeeeeea....',
      '....aedddddddddddaedddddddddddaeddddddddddda....',
      '....aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa....',
      '....aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaalaaa....',
      '.......................................lii......',
      '......................................lii.......',
      '.....................................lii........',
      '....................................lii.........',
      '...................................lii..........',
      '..................................lii...........',
      '.................................lii............',
      '................................lii.............',
      '...............................lii..............',
      '.............................llii...............',
      '............................llii................',
      '...........................llii.................',
      '..........................liii..................',
      '.........................lii....................',
      '..............aaaa......lii.....................',
      '.............aaaaaaaa..lii......................',
      '...........aaajjkaajaalii.......................',
      '...........ajkjjhjjkjlai........................',
      '..........ajjhjjjhjhlaa.........................',
      '.........ajjjkhjjhjmjaa.........................',
      '.........ajkkkkkkjmhjaa.........................',
      '.......aajjkkkkkklijaa..........................',
      '......bafjhkhhkklihjaa..........................',
      '....aaabfjjhhhhlikhjja..........................',
      '...aaaabjfjhhhhhhhhhaaa.........................',
      '.aaacccabjfjhhhhhjjjaa..........................',
      'aaaccccaabfjjjjjjaaaa...........................',
      'accccccbabaaaaaaaa..............................',
      'cccccbbbbbbaacaa................................',
      'ccccbbbbbbbaaaa.................................',
      'cccbbbbbbbbbaa..................................',
      'cbbbbbbbbbbaa...................................',
      'bbbbbbbbbbaa....................................',
      'bbbbbbbbbaa.....................................',
      'bbbbbcaaa.......................................',
    ],
    palette: { 'a': 0x291f3f, 'b': 0x2f5d6a, 'c': 0x408b91, 'd': 0x4b405b, 'e': 0x675979, 'f': 0x82cac1, 'g': 0x87737b, 'h': 0xa47b6b, 'i': 0xbf7741, 'j': 0xf2b793, 'k': 0xffdcb5, 'l': 0xffdf96, 'm': 0xfff1cc },
  },
  stats: [{ stat: 'grapple', layer: 'add', value: 1 }],
});

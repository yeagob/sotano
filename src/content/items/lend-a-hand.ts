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
      '............',
      '......cccc..',
      '.....c....c.',
      '..........c.',
      '.........c..',
      '........b...',
      '.......b....',
      '..d...b.....',
      '.dad.b......',
      'daaadb......',
      'daaaad......',
      '.dddd.......',
    ],
    palette: { a: pal('bone.paper'), b: pal('copper.base'), c: pal('bone.dim'), d: pal('mat.grass.outline') },
  },
  stats: [{ stat: 'grapple', layer: 'add', value: 1 }],
});

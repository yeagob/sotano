import { pal } from '../palette';
import { defineItem } from '../../items/types';

// PROVISIONAL NAME: "Wall Jump" is the working name until the owner names the practice (as the Triple Jump is).
// Its meaning, its credit, its Spanish name and its icon are provisional too, and the art gate (sotano-art) has
// not passed the icon. Its pool is the treasure pool, the common one, as the other quality-3 body practices use.
// Wall-only jumps cannot add the fourth rung of the jump ladder. See docs/design/built/practices/body/WALL-JUMP.md.
export default defineItem({
  id: 'wall-jump',
  name: 'Wall Jump',
  description: 'A wall is not only what stops you. Lean on what is solid beside you, and the body can push off once more.',
  effect: 'Touch a solid wall with your side to restore all your jumps, just as when you land. Each copy lets you use an extra jump from a wall after your regular air jumps, but cannot unlock the fourth jump. Staying in contact with the same wall does not restore them again.',
  pools: { treasure: 1 },
  tags: ['root', 'body'],
  color: pal('path.body.glow'),
  quality: 3,
  icon: {
    rows: [
      '............',
      '.........cc.',
      '...dd....cb.',
      '..dddd...bb.',
      '.dd..dd..aa.',
      '.d....dd.cc.',
      '.......ddcb.',
      '......cccbb.',
      '.....ccc.aa.',
      '....ccb..cc.',
      '...bba...cb.',
      '............',
    ],
    palette: { a: pal('mat.grass.outline'), b: pal('path.body.dark'), c: pal('path.body.base'), d: pal('bone.paper') },
  },
  stats: [{ stat: 'wallJumps', layer: 'add', value: 1 }],
});

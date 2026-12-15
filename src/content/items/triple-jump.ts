import { pal } from '../palette';
import { defineItem } from '../../items/types';

// PROVISIONAL NAME: "Triple Jump" is the working name until the owner names it (SKY.md §9,
// MOVEMENT-ABILITIES.md open question 1). Its meaning and icon are also provisional until the owner
// and the art gate (sotano-art) confirm them. A sky gift: its only pool is 'sky', which ItemPools never
// draws from; the won horse hands it out by id.
export default defineItem({
  id: 'triple-jump',
  name: 'Triple Jump',
  description: 'Climbing is not one leap. Each jump takes you higher than the one before, and the last one carries you where no single step could reach.',
  effect: 'Two more jumps in the air: press jump again while you are off the ground. The first rises 2× a ground jump; the second rises 8× and gives full steering in the air. Neither pushes you forward. Landing restores them. A second copy adds one more jump, which rises 16×, twice the one before it. A third copy adds nothing.',
  inspiredBy: 'Athletics: the triple jump (a sport, its generic name)',
  pools: { sky: 1 },
  tags: ['root', 'body'],
  color: pal('path.body.glow'),
  quality: 3,
  icon: {
    rows: [
      '............',
      '.....dd.....',
      '....dddd....',
      '...dd..dd...',
      '..d..cc..d..',
      '....cccc....',
      '...cc..cc...',
      '..b..cc..b..',
      '....cccc....',
      '...ccbbcc...',
      '..bbbaabbb..',
      '............',
    ],
    palette: { a: pal('mat.grass.outline'), b: pal('path.body.dark'), c: pal('path.body.base'), d: pal('bone.paper') },
  },
  // the first copy gives two air jumps; the second adds one more (a quadruple jump); a third adds nothing (the stat caps at three)
  copyStats: [[{ stat: 'airJumps', layer: 'add', value: 2 }], [{ stat: 'airJumps', layer: 'add', value: 1 }]],
});

import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'wall-slide',
  stackable: false,
  name: "Defy Gravity",
  description: "You don’t need a spider bite for the floor to stop being your only way forward.",
  effect: "Jump toward a wall and keep moving into it as you fall to cling. Use your normal movement controls to climb up, down or sideways. You can still fire. You stop at the edge; with Find a Handhold, keep moving up to climb over a clear ledge, or keep moving down to let go at the bottom. Press Jump to let go: if you have an air jump available, you jump; otherwise you drop straight down.",
  pools: { treasure: 1 }, // the treasure rooms' draw from generation 62, and the dry leaves' branch's fixed gift (#891)
  tags: ['root', 'body', 'movement', 'milagros'],
  color: pal('path.body.glow'),
  quality: 3,
  icon: {
    rows: [
      '............',
      '....ccc..cc.',
      '...cdaccccb.',
      '...cccc..bb.',
      '..c..cb..aa.',
      '...cccdd.cc.',
      '....cc..dcb.',
      '....bbcccbb.',
      '..c.cb...aa.',
      '..bcb....cc.',
      '...a.....cb.',
      '............',
    ],
    palette: { a: pal('mat.grass.outline'), b: pal('path.body.dark'), c: pal('path.body.base'), d: pal('bone.paper') },
  },
  stats: [{ stat: 'wallSlide', layer: 'add', value: 1 }],
});

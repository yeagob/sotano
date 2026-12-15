import { pal } from '../palette';
import { defineItem } from '../../items/types';

// Balasana, the child's pose: folding in to rest is also a way forward. The crouch is core behaviour behind
// the `crouch` stat (entities/stance.ts, entities/player.ts `setStance`); the control is the `crouch` action
// of the input layer (src/input/bindings.ts). RUN-AND-CROUCH.md holds every number.
export default defineItem({
  id: 'balasana',
  name: "Child's Pose",
  description: 'Folding in to rest is also a way forward. Make yourself small and low: the body that bends passes under what would stop it, and keeps its footing at the edge.',
  effect: 'Press C to crouch and press it again to stand (R3, or the body button on a phone, toggles it). Fit through 1-block gaps, never fall off edges, take half contact damage. Crouched you move at 45% speed.',
  inspiredBy: 'Balasana, the child\'s pose of yoga',
  pools: { treasure: 1 },
  tags: ['root', 'body', 'movement'],
  color: pal('path.body.glow'),
  quality: 2,
  icon: {
    rows: [
      '............',
      '.cccccccccc.',
      '.abbbbbbbba.',
      '............',
      '......ccc...',
      '.....dcccc..',
      '..dd.dcccca.',
      '..ddaccbcca.',
      '....cbbaab..',
      '.dddd.cbcc..',
      '.aaaa.aaaa..',
      '............',
    ],
    palette: { a: pal('mat.grass.outline'), b: pal('path.body.dark'), c: pal('path.body.base'), d: pal('bone.paper') },
  },
  stats: [{ stat: 'crouch', layer: 'add', value: 1 }],
});

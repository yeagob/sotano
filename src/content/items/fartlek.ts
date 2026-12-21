import { pal } from '../palette';
import { defineItem } from '../../items/types';

// Fartlek, the Swedish speed play: run for the joy of it, fast and slow as the body likes. The run is core
// behaviour behind the `run` stat (entities/player.ts `walk`, RUN-AND-CROUCH.md holds every number); the
// control is the `run` action of the input layer (src/input/bindings.ts).
export default defineItem({
  id: 'fartlek',
  name: "Walk at Your Own Pace",
  description: "Find your own rhythm and walk at your pace, not someone else’s.",
  effect: "Hold the run control to move faster. Running is ×1.4 with one copy, ×1.6 with two, ×1.8 with three and ×2 with four, the most.",
  pools: { treasure: 1 },
  maxCopies: 4,
  tags: ['root', 'body', 'movement'],
  color: pal('path.body.glow'),
  quality: 2,
  icon: {
    rows: [
      '............',
      '..aaaa......',
      '.ddddd......',
      '..adccdd....',
      '.dddddcc....',
      '..abbccd....',
      '....cccdd...',
      '...bcccccd..',
      '...bccccccd.',
      '...dddddddd.',
      '...aaa.aaaa.',
      '............',
    ],
    palette: { a: pal('mat.grass.outline'), b: pal('path.body.dark'), c: pal('path.body.base'), d: pal('bone.paper') },
  },
  // A stride tonic unlocks standard running; held copies override its pace.
  copyStats: [1.4, 1.6, 1.8, 2].map(value => [{ stat: 'run', layer: 'final', value }]),
});

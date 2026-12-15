import { pal } from '../palette';
import { defineItem } from '../../items/types';

// Fartlek, the Swedish speed play: run for the joy of it, fast and slow as the body likes. The run is core
// behaviour behind the `run` stat (entities/player.ts `walk`, RUN-AND-CROUCH.md holds every number); the
// control is the `run` action of the input layer (src/input/bindings.ts).
export default defineItem({
  id: 'fartlek',
  name: 'Fartlek',
  description: 'Speed play. Run for a while because it feels good, then walk, then run again, as the body likes. Nothing to win and nothing to measure; only the pace you choose.',
  effect: 'Hold Shift (L3, or push the stick to its edge) to run 45% faster.',
  inspiredBy: 'Fartlek, the Swedish "speed play" training',
  pools: { treasure: 1 },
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
  stats: [{ stat: 'run', layer: 'add', value: 1 }],
});

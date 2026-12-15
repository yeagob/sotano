import { pal } from '../palette';
import { defineItem } from '../../items/types';

// Each intention becomes a helix of three strands 120 degrees apart (combat/intents.ts `strandOrbit`).
// Alone it works on its own; with Bilateral Stimulation the pair is tuned by the `doublehelix` synergy.
export default defineItem({
  id: 'spiralgrowth',
  name: 'Spiral Growth',
  description: 'Growth rarely goes in a straight line. It turns around its own centre and moves on.',
  effect: 'Fire rate ×2. Your hands take turns. Each intention flies as three spiralling strands (one full, two at 40% force and mining), and intention effects carry over to each strand.',
  inspiredBy: 'The spiral of growth, seen in shells, leaves and seed heads (phyllotaxis)',
  pools: { boss: 1, vault: 1 },
  tags: ['crown', 'body', 'intent'],
  color: pal('path.body.glow'),
  quality: 4,
  icon: {
    rows: [
      '............',
      '....jjjj....',
      '...jggggj...',
      '..jg....gj..',
      '..jg.jjg.g..',
      '..jg..gg.g..',
      '...gggg..g..',
      '....kk..jg..',
      '.jjj...jg...',
      '..gggjgg....',
      '....ggg.....',
      '............',
    ],
    palette: { g: pal('path.body.base'), j: pal('path.body.glow'), k: pal('path.body.shadow') },
  },
  stats: [
    { stat: 'fireRate', layer: 'mul', value: 2 },
    { stat: 'twinCast', layer: 'add', value: 1 },
    { stat: 'spiral', layer: 'add', value: 1 },
  ],
});

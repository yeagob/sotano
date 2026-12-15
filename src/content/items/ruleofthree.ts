import { pal } from '../palette';
import { defineItem } from '../../items/types';

// Three strands at the corners of a triangle around the flight line (combat/intents.ts `strandOrbit`).
// The shares of damage and mining are TRIAD_SHARE; the triangle turns when Spiral Growth is held too.
export default defineItem({
  id: 'ruleofthree',
  name: 'Rule of Three',
  description: 'Three known things give the one you do not know. Three strands, each carrying its share of the answer.',
  effect: 'Each intention flies as three in a triangle that widens as it travels; each carries 70% of the force and mining.',
  inspiredBy: 'The rule of three, a proportion from three known terms (classical arithmetic)',
  pools: { treasure: 1 },
  tags: ['brow', 'mind', 'intent'],
  color: pal('path.mind.glow'),
  quality: 3,
  icon: {
    rows: [
      '....pppp....',
      '....pggb....',
      '....pggb....',
      '....bbbb....',
      '...bb..bb...',
      '...bd..bd...',
      '..bb....bb..',
      '.bb......bb.',
      'pppp....pppp',
      'pggbbbbbpggb',
      'pggbddddpggb',
      'bbbb....bbbb',
    ],
    palette: { p: pal('bone.paper'), g: pal('chakra.brow.base'), b: pal('path.mind.base'), d: pal('path.mind.shadow') },
  },
  stats: [{ stat: 'triad', layer: 'add', value: 1 }],
});

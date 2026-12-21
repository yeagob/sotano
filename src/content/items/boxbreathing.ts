import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'boxbreathing',
  name: 'Box Breathing',
  description: 'Practice box breathing. It is a meditation method that can help you calm down.',
  effect: '+1 heart container and a full heal when picked up. Losing it removes the container. Each copy adds another container and heals fully again when picked up.',
  teaching: 'Imagine tracing a square, one side for each step. Breathe in for a count of four. Hold for four. Breathe out for four. Rest without breath for another four counts, without forcing. Return to the first side and repeat at a comfortable pace.',
  pools: { treasure: 1, boss: 1 },
  tags: ['root', 'body', 'emotion'],
  color: pal('path.body.glow'),
  quality: 2,
  icon: {
    rows: [
      '............',
      '.ddccccbbdd.',
      '.ddcccbbadd.',
      '.ba......cc.',
      '.bb......cc.',
      '.cb..dd..cc.',
      '.cc..dd..bc.',
      '.cc......bb.',
      '.cc......ab.',
      '.ddabbcccdd.',
      '.ddbbccccdd.',
      '............',
    ],
    palette: { a: pal('mat.grass.outline'), b: pal('path.body.dark'), c: pal('path.body.base'), d: pal('bone.paper') },
  },
  // a heart container is a stat, so losing the practice takes the container away again
  stats: [{ stat: 'maxHearts', layer: 'add', value: 1 }],
  onGain(api) { api.heal(99, 'boxbreathing'); },
});

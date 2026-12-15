import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'boxbreathing',
  name: 'Box Breathing',
  description: 'In for four, hold for four, out for four: one more heart, and you heal completely.',
  effect: '+1 heart container and a full heal when picked up. Losing it removes the container.',
  teaching: 'Four equal sides: breathe in, hold, breathe out, rest. A steady rhythm calms the mind and body.',
  inspiredBy: 'Box breathing (paced breathing)',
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

import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'grounding',
  name: 'Grounding',
  description: 'Rooted in the body, you push with your whole weight: kick twice as hard.',
  effect: 'Kicks are twice as strong. Reach +1 block.',
  teaching: 'Feel the ground beneath your feet. When you are rooted, every action carries your full weight.',
  inspiredBy: 'Somatic grounding techniques',
  pools: { treasure: 1 },
  tags: ['root', 'body', 'contact'],
  color: pal('path.body.glow'),
  quality: 1,
  icon: {
    rows: [
      '............',
      '..ddddd.....',
      '..bcccb.....',
      '..bcdcb.....',
      '..bccccc....',
      '..bccdccdc..',
      '..bcccccccb.',
      '..aaaaaaaaa.',
      '...dc..cd...',
      '..dd..d.dd..',
      '.d...dd...d.',
      '............',
    ],
    palette: { a: pal('mat.grass.outline'), b: pal('path.body.dark'), c: pal('path.body.base'), d: pal('bone.paper') },
  },
  stats: [
    { stat: 'kick', layer: 'mul', value: 2 },
    { stat: 'reach', layer: 'add', value: 1 },
  ],
});

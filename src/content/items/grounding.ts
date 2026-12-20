import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';
import { GROUNDING_ID, GROUNDING_THROW_SPEED } from '../../combat/grounding';

export default defineItem({
  id: GROUNDING_ID,
  name: 'Grounding',
  description: 'Your feet connect you to the centre of the planet.',
  effect: 'With your feet on the ground, you take half the knockback and repel projections that run into you. Kick or throw a block and it flies faster, harder and farther.',
  teaching: 'Plant your feet and feel your weight resting on the ground. Imagine roots growing from the soles of your feet towards the centre of the planet. Let the earth hold what you do not need to carry. Try this visualisation in the morning before leaving home, and notice how your day changes.',
  pools: { treasure: 1 },
  tags: ['root', 'body', 'contact'],
  color: pal('path.body.glow'),
  quality: 1,
  stackable: false,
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
  // The throw event is for voxel blocks only. Loose parts and flasks keep their existing launch speed.
  hooks: [hook('throw', e => { e.speed *= GROUNDING_THROW_SPEED; }, { id: 'throw-farther', priority: 30 })],
});

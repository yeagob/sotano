import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'exposure',
  name: "Step Outside Your Comfort Zone",
  description: "Our horizons widen when we dare to try something new.",
  effect: "Walking into the blocks around you wears them down, except the ones underfoot. Every copy adds 20 block damage per second. Armor still counts.",
  pools: { treasure: 1 },
  tags: ['heart', 'emotion', 'body', 'contact'],
  color: pal('path.emotion.glow'),
  quality: 2,
  icon: {
    rows: [
      '............',
      '.......cccc.',
      '...c...lccc.',
      '......cdlll.',
      '....w.ldccc.',
      '...ww..lccl.',
      '.wwww..dlll.',
      '.wwww.llccc.',
      '...ww.ldccc.',
      '....c..dlll.',
      '...c..cdccc.',
      '............',
    ],
    palette: { d: pal('rock.f4.base'), l: pal('path.mind.glow'), w: pal('bone.paper'), c: pal('copper.hi') },
  },
  // contact wear is a core rule driven by the `crush` stat (block damage per second of contact)
  stats: [{ stat: 'crush', layer: 'add', value: 20 }],
});

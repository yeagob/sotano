import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'exposure',
  name: 'Exposure',
  description: 'Walk into your fears and they wear away: whatever you press against crumbles, little by little.',
  effect: 'Walking into any block around you (never the ones below) wears it down: 20 block damage per second, armor still counts. Soft blocks fall at once, obsidian takes seconds.',
  inspiredBy: 'Exposure therapy (cognitive behavioural therapy)',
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

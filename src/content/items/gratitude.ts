import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'gratitude',
  name: 'Gratitude Journal',
  description: 'Notice what is going well: cleared rooms reward you more often.',
  effect: 'Luck +1.5: cleared rooms leave a reward more often.',
  teaching: 'When you notice what is good, more good things appear. Gratitude opens the door to abundance.',
  inspiredBy: 'Gratitude journaling (positive psychology)',
  pools: { treasure: 1 },
  tags: ['heart', 'emotion'],
  color: pal('path.emotion.glow'),
  quality: 1,
  icon: {
    rows: [
      '............',
      '..lllll..ww.',
      '.lvvvvvd.ww.',
      '.lwwvwwd.wl.',
      '.lwwwwwdwlv.',
      '.lvwwwvdwl..',
      '.lvvwvvdl...',
      '.vvvvvvl....',
      '.ldddddv....',
      '.wwwvwwv....',
      '..ddvdd.....',
      '............',
    ],
    palette: { d: pal('rock.f4.base'), v: pal('path.mind.base'), l: pal('path.mind.glow'), w: pal('bone.paper') },
  },
  stats: [{ stat: 'luck', layer: 'add', value: 1.5 }],
});

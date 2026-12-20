import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

export default defineItem({
  id: 'gratitude',
  name: 'Write About What You’re Going Through',
  description: 'When you write down what you are going through, it weighs less and you can see it more clearly.',
  effect: 'The first time you return to a cleared room, loose blocks settle back into place and a reward may appear.',
  teaching: 'Writing helps you let go of what weighs on you and put what you are going through into perspective. If something is on your mind, write it down however it comes out. If you want to make a habit of it, keep a journal: at the end of the day, take some time to write about what happened and process it.',
  pools: { treasure: 1 },
  tags: ['heart', 'emotion'],
  color: pal('path.emotion.glow'),
  quality: 3,
  stackable: false,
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
  hooks: [
    hook('roomEnter', (e, api) => {
      if (!e.firstVisit) api.revisitClearedRoom?.(e.room);
    }, { id: 'revisit', priority: 220 }),
  ],
});

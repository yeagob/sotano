import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

export default defineItem({
  id: 'thoughtstopping',
  name: 'Thought Stopping',
  description: 'Stop the loop, and the thought has nowhere left to go.',
  effect: 'A projection hit by an intention freezes for 2 seconds: it stops moving and cannot touch you.',
  inspiredBy: 'Thought stopping (cognitive behavioural therapy)',
  pools: { treasure: 1 },
  tags: ['throat', 'mind', 'intent'],
  color: pal('path.mind.glow'),
  quality: 3,
  icon: {
    rows: [
      '............',
      '.....hp.....',
      '..p.phhp.p..',
      '...bbbbbb...',
      '...hh..hh...',
      '.bbhh..hhbb.',
      '.bbhh..hhbb.',
      '...hh..hh...',
      '...bbbbbb...',
      '..p.phhp.p..',
      '.....pi.....',
      '............',
    ],
    palette: { i: pal('ink.bevel'), b: pal('path.mind.base'), p: pal('chakra.throat.base'), h: pal('bone.paper') },
  },
  hooks: [
    hook('intentHit', (e, api) => {
      if (e.kind === 'actor') api.freeze(e.target, 2);
    }, { id: 'freeze', priority: 200 }),
  ],
});

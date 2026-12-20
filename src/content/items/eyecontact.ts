import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';
import { DOWSING_PAUSED } from './dowsing';

// Eye Contact and Dowsing both steer intentions. Only one of them guides at a time: the one gained last
// writes `homingTarget` last (see dowsing.ts and tests/aim-practices.test.ts). While Dowsing is paused (#997)
// it has no effect, so it is not set aside and Eye Contact guides alone.
export default defineItem({
  id: 'eyecontact',
  name: "Look into Someone’s Eyes",
  description: "Sometimes it takes looking someone in the eye to see ourselves.",
  effect: "Your intentions curve toward the nearest projection.",
  pools: { treasure: 1 },
  stackable: false,
  tags: ['throat', 'will', 'aim'],
  color: pal('path.will.glow'),
  quality: 3,
  icon: {
    rows: [
      '............',
      '............',
      '.....h......',
      '..p..p..p...',
      '...pppppp...',
      '..ppibbbip..',
      '.phhbhbbhhp.',
      '.hhhbiibhhh.',
      '..phbiibhp..',
      '...ppbbpp...',
      '....pppp....',
      '............',
    ],
    palette: { i: pal('ink.bevel'), b: pal('path.will.glow'), p: pal('chakra.throat.base'), h: pal('bone.paper') },
  },
  messages: { takesOver: 'Look into Someone’s Eyes now guides your intentions; Dowsing is set aside.' },
  onGain(api) { if (!DOWSING_PAUSED && api.has('dowsing')) api.toast('takesOver'); },
  hooks: [
    // strong enough to bend a shot into a projection a few blocks off the line (3 only grazes it);
    // the last gained of Dowsing and Eye Contact writes last, so it sets both the strength and the target
    hook('fire', e => { e.intent.homing = 10; e.intent.homingTarget = 'projection'; e.intent.unboundedProjectionHoming = true; }, { id: 'aim', priority: 20 }),
  ],
});

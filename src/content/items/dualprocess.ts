import { VOLLEY_SHARE } from '../../combat/intents';
import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

export default defineItem({
  id: 'dualprocess',
  name: "Contemplating Polarity",
  description: "A pendulum doesn’t swing back all at once. Give it time and you’ll see it swing the other way.",
  effect: "Each shot fires two intentions. Both carry 60% of the force and mining.",
  pools: { treasure: 1 },
  stackable: false,
  tags: ['brow', 'mind', 'intent'],
  color: pal('path.mind.glow'),
  quality: 2,
  icon: {
    rows: [
      '............',
      '......ppp...',
      '.....pgggb..',
      '..bbbbgpgbd.',
      '..ddddggbd..',
      '.....ddbd...',
      '......ppp...',
      '.....pgggb..',
      '..bbbbgpgbd.',
      '..ddddggbd..',
      '.....ddbd...',
      '............',
    ],
    palette: { p: pal('bone.paper'), g: pal('chakra.brow.base'), b: pal('path.mind.base'), d: pal('path.mind.shadow') },
  },
  hooks: [
    hook('fire', e => { e.intent.volley += 1; e.intent.leadVolleyShare = VOLLEY_SHARE; }, { id: 'second-look', priority: 20 }),
  ],
});

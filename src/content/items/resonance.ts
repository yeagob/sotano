import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

const HUM_PER_INTENTION = 0.01;

export default defineItem({
  id: 'resonance',
  name: 'Resonance',
  description: 'When one thought rings true, the ones near it start to hum.',
  effect: 'Each other intention in flight in the room adds 1% to the force of the intention you fire.',
  inspiredBy: 'Sympathetic resonance (physics); a nod to attunement in therapy',
  pools: { treasure: 1 },
  tags: ['throat', 'mind', 'electric', 'intent'],
  color: pal('path.mind.glow'),
  quality: 3,
  icon: {
    rows: [
      '............',
      '...b....b...',
      '..b..pp..b..',
      '..b.phhp.b..',
      '.hi.hbbi.ih.',
      '.hp.hbbi.ph.',
      '.hp.phhp.ph.',
      '.bi..ii..ib.',
      '..b......b..',
      '...b....b...',
      '............',
      '............',
    ],
    palette: { i: pal('ink.bevel'), b: pal('path.mind.base'), p: pal('chakra.throat.base'), h: pal('bone.paper') },
  },
  hooks: [
    hook('fire', (e, api) => {
      e.intent.damage *= 1 + HUM_PER_INTENTION * api.intentsHere();
    }, { id: 'hum', priority: 90 }),
  ],
});

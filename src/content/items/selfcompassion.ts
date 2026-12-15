import { pal } from '../palette';
import { defineItem } from '../../items/types';

export default defineItem({
  id: 'selfcompassion',
  name: 'Self-Compassion',
  description: 'You speak to yourself the way you would to a friend, and a little more room opens in you.',
  effect: '+1 heart container, and it heals one heart when you take it.',
  teaching: 'Treat yourself as you would a friend. Kindness to yourself creates space for growth and healing.',
  inspiredBy: 'Self-compassion (Kristin Neff, Self-Compassion, 2011)',
  pools: { treasure: 1 },
  tags: ['heart', 'emotion'],
  color: pal('path.emotion.glow'),
  quality: 2,
  icon: {
    rows: [
      '............',
      '....l..l....',
      '...lwlvlv...',
      '...lwwllv...',
      '.w..vllv..w.',
      '.wl..vv..lw.',
      '.wlw....wlw.',
      '.vlww..wwlv.',
      '..vllwwllv..',
      '...vvllvv...',
      '....vddv....',
      '............',
    ],
    palette: { d: pal('rock.f4.base'), v: pal('path.mind.base'), l: pal('path.mind.glow'), w: pal('bone.paper') },
  },
  stats: [{ stat: 'maxHearts', layer: 'add', value: 1 }],
  onGain(api) {
    api.heal(2);
  },
});

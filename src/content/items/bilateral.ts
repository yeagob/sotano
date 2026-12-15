import { pal } from '../palette';
import { defineItem } from '../../items/types';

// The turns of the hands: the Player's castSide flips after each shot while `twinCast` is on, and
// Game.fire() starts each shot from that side. Every hook on `fire` still applies to every shot.
export default defineItem({
  id: 'bilateral',
  name: 'Bilateral Stimulation',
  description: 'Sway slowly and let your weight shift from side to side. That is how the small dance begins.',
  effect: 'Fire rate ×2. Your hands take turns: each shot is cast by the other hand, and every practice you carry applies to each shot.',
  inspiredBy: 'Bilateral stimulation, alternating left and right (EMDR, Francine Shapiro)',
  pools: { treasure: 1 },
  tags: ['sacral', 'body', 'intent'],
  color: pal('path.emotion.glow'),
  quality: 3,
  icon: {
    rows: [
      '............',
      '...w........',
      '..www....w..',
      '...w....www.',
      '...l.....w..',
      '..ll.....l..',
      '..lv....ll..',
      '.wwv....lv..',
      '.wwlv...vww.',
      '..vlv..vlww.',
      '..vdd..ddv..',
      '............',
    ],
    palette: { d: pal('rock.f4.base'), v: pal('path.mind.base'), l: pal('path.mind.glow'), w: pal('bone.paper') },
  },
  stats: [
    { stat: 'fireRate', layer: 'mul', value: 2 },
    { stat: 'twinCast', layer: 'add', value: 1 },
  ],
});

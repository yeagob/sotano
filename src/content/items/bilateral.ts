import { pal } from '../palette';
import { defineItem } from '../../items/types';

// The turns of the hands: the Player's castSide flips after each shot while `twinCast` is on, and
// Game.fire() starts each shot from that side. Every hook on `fire` still applies to every shot.
export default defineItem({
  id: 'bilateral',
  name: 'Bilateral Stimulation',
  description: 'Sway slowly and let your weight shift from side to side. That is how the small dance begins.',
  effect: 'Before other bonuses, fire rate ×2 with one copy, ×3 with two, ×4 with three. Each extra copy adds another ×1 of base fire rate, up to the fire-rate cap. From the first copy, your hands take turns and your practices apply to every shot.',
  inspiredBy: 'Bilateral stimulation, alternating left and right (EMDR, Francine Shapiro)',
  pools: { treasure: 1 },
  tags: ['sacral', 'body', 'intent'],
  color: pal('path.body.glow'),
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

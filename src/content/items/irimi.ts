import { pal } from '../palette';
import { defineItem } from '../../items/types';

// Irimi, the entering step of aikido: step into the movement instead of away from it. The dash is core
// behaviour behind the `dash` stat (entities/player.ts `startDash`), read from the double tap, the double
// flick and the swipe of the input layer (src/input/gestures.ts). DASH.md holds every number.
export default defineItem({
  id: 'irimi',
  name: 'Irimi',
  description: 'Entering, not retreating. When something comes at you, the way out is not backwards: step into the movement, quickly and cleanly, and be somewhere else before it arrives.',
  effect: 'Double-tap a direction (double-flick the stick, or the body button on a phone) to dash 4.5 blocks that way. Dash forward while looking up to rise (up to 3.5 blocks). Untouchable while dashing: each projection you pass through takes 7 damage, and the blocks in your way break (up to deepstone; obsidian, frames and harder stop you, and the dash never digs below your feet). Cooldown 0.8 s; one dash in the air until you land. In water a dash covers half the way. A horizontal dash during your first, second, third or fourth jump goes 2×, 4×, 8× or 16× as far without changing your jump height. Each extra copy adds 10% horizontal distance on dry land and cuts the cooldown by 0.1 s, to a maximum of +30% and a minimum of 0.5 s.',
  inspiredBy: 'Irimi, the entering step of aikido',
  pools: { treasure: 1 },
  tags: ['root', 'body', 'movement'],
  color: pal('path.body.glow'),
  quality: 4,
  icon: {
    rows: [
      '............',
      '......bbc...',
      '......bbc...',
      '.....ddaa...',
      '...c..dd....',
      '..ccccddd...',
      '.cccccdddd..',
      '...cccddd...',
      '..c...dd....',
      '.....dda....',
      '......bbc...',
      '............',
    ],
    palette: { a: pal('mat.grass.outline'), b: pal('path.body.dark'), c: pal('path.body.base'), d: pal('bone.paper') },
  },
  stats: [{ stat: 'dash', layer: 'add', value: 1 }],
});

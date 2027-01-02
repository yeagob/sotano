import { pal } from '../palette';
import { defineItem, hook } from '../../items/types';

/** A projection this close to a bounce point is what the setback was pointing at. */
export const SEEK_RANGE = 8;
/** Damage multiplier applied at every bounce; the bounces stack. */
export const REFRAME = 1.25;

export default defineItem({
  id: 'reframing',
  name: 'Reframing',
  description: 'Looked at again, a setback points at what matters.',
  effect: 'Intentions bounce once more. After each bounce an intention turns toward the nearest projection within 8 blocks and carries +25% force.',
  copyEffects: ['One more bounce, and each bounce multiplies the force by 1.25 once more.'],
  pools: { treasure: 1 },
  tags: ['throat', 'emotion', 'intent', 'bounce'],
  color: pal('path.emotion.glow'),
  quality: 3,
  icon: {
    rows: [
      '................................................',
      '................................................',
      '................................................',
      '....aaaaaaaaaaa..................aaaaaaaaaaa....',
      '...aadddddddddd..................ddddddddddaa...',
      '..aaddddddddddd..................dddddddddddaa..',
      '..aaddddddddddd..................dddddddddddaa..',
      '..aadddaaaaaaaa..................aaaaaaaadddaa..',
      '..aadddaaaaaaaa..................aaaaaaaadddaa..',
      '..aaddda......................aa........adddaa..',
      '..aaddda......................aaaaaaaaaaadddaa..',
      '..aaddda......................aabcbbbbbaadddaa..',
      '..aaddda.....................aabbcccccbaadddaa..',
      '..aaddda.....................aabbcccccbaadddaa..',
      '..aaddda.....................aabccccccbbadddaa..',
      '............................aaabccccccbbaa......',
      '...........................aaabcccccccbbaa......',
      '..........................aaabceccbaaaaaaa......',
      '.........................aaabceeebaaaaaaaa......',
      '........................aaacceeebaaa............',
      '.......................aaacceeecaaa.............',
      '......................aaacceeecaaa..............',
      '....................aaaacceeecbaa...............',
      '...................aaabcceeecbaaa...............',
      '..................aaabcceeecbaaa................',
      '.................aaabcceeecbaaa.................',
      '................aaabcceeeccaaa..................',
      '...............aaaccceeeccaaa...................',
      '..............aaaccceeeccaaa....................',
      '.............aaaccceeeccaaa.....................',
      '.............aaccceeeccaaa......................',
      '............aabcceeeccbaa.......................',
      '............aabceeecccaaa.......................',
      '...adddaa..aabcccecccaaa................adddaa..',
      '...adddaa..aaaccccccaaa.................adddaa..',
      '...adddaa...aaaccccaaa..................adddaa..',
      '...adddaa....aaacbaaa...................adddaa..',
      '...adddaa.....aaaaa.....................adddaa..',
      '...adddaa......aaa......................adddaa..',
      '...adddaa........................aaaaaaaadddaa..',
      '...adddaaaaaaaa..................aaaaaaaadddaa..',
      '...addddddddddd..................dddddddddddaa..',
      '...addddddddddd..................dddddddddddaa..',
      '...aadddddddddd..................ddddddddddaa...',
      '....aaaaaaaaaaa..................aaaaaaaaaaa....',
      '.....aaaaaaaaaa.................................',
      '................................................',
      '................................................',
    ],
    palette: { 'a': 0x291f3f, 'b': 0x48769e, 'c': 0x8cdbed, 'd': 0xdd9e87, 'e': 0xfff0c8 },
  },
  hooks: [
    hook('fire', e => { e.intent.bounces += 1; }, { id: 'rebound', priority: 20 }),
    hook('intentBounce', (e, api) => {
      const p = api.nearestProjection(e.x, e.y, e.z, SEEK_RANGE, []);
      if (p) {
        const dx = p.x - e.x, dy = p.y - e.y, dz = p.z - e.z;
        const d = Math.hypot(dx, dy, dz);
        const speed = Math.hypot(e.vx, e.vy, e.vz);
        if (d > 1e-9) {
          e.vx = dx / d * speed; e.vy = dy / d * speed; e.vz = dz / d * speed;
        }
      }
      e.intent.damage *= REFRAME;
    }, { id: 'seek', priority: 50 }),
  ],
});

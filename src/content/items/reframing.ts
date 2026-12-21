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
  effect: 'Intentions bounce once more. After each bounce an intention turns toward the nearest projection within 8 blocks and carries +25% force. Each extra copy adds one more bounce and another +25% force per bounce, multiplying.',
  pools: { treasure: 1 },
  tags: ['throat', 'emotion', 'intent', 'bounce'],
  color: pal('path.emotion.glow'),
  quality: 3,
  icon: {
    rows: [
      '............',
      '.ppp...hhhh.',
      '.pi.....bhh.',
      '.p.....bhbh.',
      '......bhb.h.',
      '.hh..bhb....',
      '..hbbhb.....',
      '...hhb....p.',
      '...pb....ip.',
      '.........pp.',
      '...pph..ppp.',
      '............',
    ],
    palette: { i: pal('ink.bevel'), b: pal('path.emotion.glow'), p: pal('chakra.throat.base'), h: pal('bone.paper') },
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

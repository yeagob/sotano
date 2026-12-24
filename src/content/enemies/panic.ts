import { panicJoints, panicLight, panicMotion } from './panic-light';
import { burst } from '../../enemies/behaviours';
import { defineEnemy } from '../../enemies/types';

// Panic, "Something is wrong, something is wrong." (docs/art/DECISIONS.md §8.10). It wants to
// protect you: an alarm that rings when nothing is on fire. Small, dark husk, glyph "✳": all head,
// hands up, four quick legs, captive light inside that shows through a stitched crack. It swells in
// three steps and the alarm goes white; what it breaks is often the way forward. Texel units.
export default defineEnemy({
  id: 'panic',
  name: 'Panic',
  pattern: 'Anxiety spiralling into panic',
  hp: 14,
  speed: 2.4,
  size: [0.38, 0.9],
  contactDamage: 0,
  cost: 2,
  minFloor: 1,
  drops: { bomb: 0.25, heart: 0.05 },
  behaviour: burst({ trigger: 2.2, fuse: 0.9, radius: 2.2, rush: 1.4, planted: true }),
  // an alarm that rings when nothing is on fire: water (feeling it) calms it down for a while, even
  // mid-swell; real fire is what it was always waiting for, and it goes off at once
  elements: {
    water: { speed: 0.5, path: 'cross', enter: e => { e.state = 'calm'; e.timer = 2.5; e.pulse = 0; } },
    fire: { path: 'avoid', enter: e => { if (e.state !== 'swell') { e.state = 'swell'; e.timer = 0.3; } } },
    lava: { path: 'avoid', enter: e => { if (e.state !== 'swell') { e.state = 'swell'; e.timer = 0.3; } } },
  },
  model: panicLight,
  joints: panicJoints,
  motion: panicMotion,
  surface: '01L',
});

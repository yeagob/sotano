import { wonderJoints, wonderLight, wonderMotion } from './wonder-light';
import { flee } from '../../enemies/behaviours';
import { defineEnemy } from '../../enemies/types';

// Wonder: the curiosity that leads you down. A small moth of pale paper that drifts among the roots
// and keeps away from you; it never touches you and never fights. A negative intention sends it into the
// blocks until its room clears, a positive one mends it. Not a projection: no husk, no cold eye, no glow (light is yours).
export default defineEnemy({
  id: 'wonder',
  kind: 'creature',
  name: 'Wonder',
  pattern: 'Curiosity',
  hp: 3,
  speed: 1.4,
  size: [0.2, 0.4],
  contactDamage: 0,
  // never part of a roster: only spawned as the roots' ambient life
  cost: 99,
  minFloor: 99,
  behaviour: flee({ hover: 1.1, scared: 4 }),
  model: wonderLight,
  joints: wonderJoints,
  motion: wonderMotion,
  surface: '01L',
});

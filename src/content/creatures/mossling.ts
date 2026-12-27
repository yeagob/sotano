import { mosslingJoints, mosslingLight, mosslingMotion } from './mossling-light';
import { wander } from '../../enemies/behaviours';
import { defineEnemy } from '../../enemies/types';

export default defineEnemy({
  id: 'mossling',
  kind: 'creature',
  responds: 'positive',
  name: 'Mossling',
  pattern: 'Rest',
  hp: 6,
  speed: 0.35,
  size: [0.22, 0.3],
  contactDamage: 0,
  cost: 99,
  minFloor: 0,
  maxFloor: 0,
  behaviour: wander({ hover: 0, near: 1.5, far: 4 }),
  model: mosslingLight,
  joints: mosslingJoints,
  motion: mosslingMotion,
  surface: '01L',
});

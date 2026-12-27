import { leaflingJoints, leaflingLight, leaflingMotion } from './leafling-light';
import { wander } from '../../enemies/behaviours';
import { defineEnemy } from '../../enemies/types';

export default defineEnemy({
  id: 'leafling',
  kind: 'creature',
  responds: 'positive',
  name: 'Leafling',
  pattern: 'Wonder',
  hp: 3,
  speed: 0.5,
  size: [0.16, 0.22],
  contactDamage: 0,
  cost: 99,
  minFloor: 1,
  maxFloor: 5,
  behaviour: wander({ hover: 1.2, near: 2, far: 5 }),
  model: leaflingLight,
  joints: leaflingJoints,
  motion: leaflingMotion,
  surface: '01L',
});

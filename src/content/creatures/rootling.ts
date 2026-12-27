import { rootlingJoints, rootlingLight, rootlingMotion } from './rootling-light';
import { wander } from '../../enemies/behaviours';
import { defineEnemy } from '../../enemies/types';

export default defineEnemy({
  id: 'rootling',
  kind: 'creature',
  name: 'Rootling',
  pattern: 'Curiosity',
  hp: 4,
  speed: 0.9,
  size: [0.16, 0.3],
  contactDamage: 0,
  cost: 99,
  minFloor: 0,
  maxFloor: 0,
  behaviour: wander({ hover: 0, near: 2, far: 6 }),
  model: rootlingLight,
  joints: rootlingJoints,
  motion: rootlingMotion,
  surface: '01L',
});

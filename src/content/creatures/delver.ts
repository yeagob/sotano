import { delverJoints, delverLight, delverMotion } from './delver-light';
import { wander } from '../../enemies/behaviours';
import { defineEnemy } from '../../enemies/types';

export default defineEnemy({
  id: 'delver',
  kind: 'creature',
  name: 'Delver',
  pattern: 'Play',
  hp: 5,
  speed: 1.1,
  size: [0.2, 0.22],
  contactDamage: 0,
  cost: 99,
  minFloor: 1,
  maxFloor: 3,
  behaviour: wander({ hover: 0, near: 2, far: 5 }),
  model: delverLight,
  joints: delverJoints,
  motion: delverMotion,
  surface: '01L',
});

import { drifterJoints, drifterLight, drifterMotion } from './drifter-light';
import { wander } from '../../enemies/behaviours';
import { defineEnemy } from '../../enemies/types';

export default defineEnemy({
  id: 'drifter',
  kind: 'creature',
  name: 'Drifter',
  pattern: 'Lightness',
  hp: 5,
  speed: 0.5,
  size: [0.34, 0.12],
  contactDamage: 0,
  cost: 99,
  minFloor: 5,
  maxFloor: 6,
  behaviour: wander({ hover: 2.2, near: 3, far: 7 }),
  model: drifterLight,
  joints: drifterJoints,
  motion: drifterMotion,
  surface: '01L',
});

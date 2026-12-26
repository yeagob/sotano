import { starMiteJoints, starMiteLight, starMiteMotion } from './star-mite-light';
import { wander } from '../../enemies/behaviours';
import { defineEnemy } from '../../enemies/types';

export default defineEnemy({
  id: 'star-mite',
  kind: 'creature',
  responds: 'positive',
  name: 'Star-mite',
  pattern: 'Joining what is apart',
  hp: 2,
  speed: 0.7,
  size: [0.12, 0.16],
  contactDamage: 0,
  cost: 99,
  minFloor: 1,
  maxFloor: 5,
  behaviour: wander({ hover: 2, near: 2.5, far: 6 }),
  model: starMiteLight,
  joints: starMiteJoints,
  motion: starMiteMotion,
  surface: '01L',
});

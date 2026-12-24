import { chirperJoints, chirperLight, chirperMotion } from './chirper-light';
import { chirp, wander } from '../../enemies/behaviours';
import { defineEnemy } from '../../enemies/types';

export default defineEnemy({
  id: 'chirper',
  kind: 'creature',
  name: 'Chirper',
  pattern: 'The gut feeling',
  hp: 3,
  speed: 0.8,
  size: [0.14, 0.2],
  contactDamage: 0,
  cost: 99,
  minFloor: 1,
  maxFloor: 2,
  behaviour: chirp({ every: 2.6, base: wander({ hover: 0.6, near: 2.5, far: 6 }) }),
  model: chirperLight,
  joints: chirperJoints,
  motion: chirperMotion,
  surface: '01L',
});

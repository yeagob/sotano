import { ferrybackJoints, ferrybackLight, ferrybackMotion } from './ferryback-light';
import { wander } from '../../enemies/behaviours';
import { defineEnemy } from '../../enemies/types';

export default defineEnemy({
  id: 'ferryback',
  kind: 'creature',
  name: 'Ferryback',
  pattern: 'Being carried',
  hp: 14,
  speed: 0.6,
  size: [0.42, 0.2],
  contactDamage: 0,
  cost: 99,
  minFloor: 3,
  maxFloor: 4,
  elements: { water: { path: 'dwell', speed: 1 } },
  behaviour: wander({ hover: 0.4, near: 3, far: 6 }),
  model: ferrybackLight,
  joints: ferrybackJoints,
  motion: ferrybackMotion,
  surface: '01L',
});

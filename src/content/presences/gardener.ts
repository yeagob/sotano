import { gardenerJoints, gardenerLight, gardenerMotion } from './gardener-light';
import { defineEnemy } from '../../enemies/types';
import { still } from './still';

export default defineEnemy({
  id: 'gardener',
  kind: 'creature',
  responds: 'positive',
  name: 'The Gardener',
  pattern: 'Care, patience, cultivation',
  hp: 1,
  speed: 0,
  size: [0.4, 1.4],
  contactDamage: 0,
  cost: 99,
  minFloor: 99,
  presence: true,
  behaviour: still,
  model: gardenerLight,
  joints: gardenerJoints,
  motion: gardenerMotion,
  face: { blink: 5, glance: 6, moods: { hurt: { open: 0.4, slant: -0.2 } } },
  surface: '01L',
});

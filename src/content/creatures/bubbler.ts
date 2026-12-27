import { bubblerJoints, bubblerLight, bubblerMotion } from './bubbler-light';
import { wander } from '../../enemies/behaviours';
import { defineEnemy } from '../../enemies/types';

export default defineEnemy({
  id: 'bubbler',
  kind: 'creature',
  name: 'Bubbler',
  pattern: 'Breath, the body\'s rhythm',
  hp: 4,
  speed: 0.9,
  size: [0.18, 0.18],
  contactDamage: 0,
  cost: 99,
  minFloor: 3,
  maxFloor: 4,
  elements: { water: { path: 'dwell', speed: 1.1 } },
  behaviour: wander({ hover: 0.8, near: 2, far: 5 }),
  model: bubblerLight,
  joints: bubblerJoints,
  motion: bubblerMotion,
  surface: '01L',
});

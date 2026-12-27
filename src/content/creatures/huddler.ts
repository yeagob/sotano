import { huddlerLight } from './huddler-light';
import { wander } from '../../enemies/behaviours';
import { defineEnemy } from '../../enemies/types';

export default defineEnemy({
  id: 'huddler',
  kind: 'creature',
  responds: 'positive',
  name: 'Huddler',
  pattern: 'Warmth shared',
  hp: 4,
  speed: 0.7,
  size: [0.2, 0.22],
  contactDamage: 0,
  cost: 99,
  minFloor: 9,
  maxFloor: 9,
  elements: { water: { path: 'cross', speed: 0.9 } },
  behaviour: wander({ hover: 0, near: 1.5, far: 3 }),
  model: huddlerLight,
  surface: '01L',
});

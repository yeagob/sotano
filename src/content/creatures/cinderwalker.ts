import { cinderwalkerLight } from './cinderwalker-light';
import { wander } from '../../enemies/behaviours';
import { defineEnemy } from '../../enemies/types';

export default defineEnemy({
  id: 'cinderwalker',
  kind: 'creature',
  name: 'Cinderwalker',
  pattern: 'Walking through fire',
  hp: 6,
  speed: 1,
  size: [0.2, 0.28],
  contactDamage: 0,
  cost: 99,
  minFloor: 7,
  maxFloor: 8,
  elements: { lava: { path: 'cross', harm: 0, speed: 0.9 }, fire: { path: 'cross', harm: 0, speed: 0.9 } },
  behaviour: wander({ hover: 0, near: 2, far: 5 }),
  model: cinderwalkerLight,
  surface: '01L',
});

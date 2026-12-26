import { inkmiteLight } from './inkmite-light';
import { wander } from '../../enemies/behaviours';
import { defineEnemy } from '../../enemies/types';

export default defineEnemy({
  id: 'inkmite',
  kind: 'creature',
  name: 'Inkmite',
  pattern: 'Letting things go',
  hp: 2,
  speed: 1.3,
  size: [0.1, 0.14],
  contactDamage: 0,
  cost: 99,
  minFloor: 5,
  maxFloor: 6,
  behaviour: wander({ hover: 0.5, near: 1.5, far: 4 }),
  model: inkmiteLight,
  surface: '01L',
});

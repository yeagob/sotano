import { vault } from '../../enemies/vault';
import { perfectionismJoints, perfectionismLight, perfectionismMotion } from './perfectionism-light';
import { chase } from '../../enemies/behaviours';
import { defineEnemy } from '../../enemies/types';

export default defineEnemy({
  id: 'perfectionism',
  name: 'Perfectionism',
  pattern: 'It has to be perfect.',
  hp: 28,
  speed: 0.8,
  size: [0.4, 1.4],
  contactDamage: 4,
  cost: 3,
  minFloor: 3,
  maxFloor: 6,
  shell: { plates: 6, plateHp: 4 },
  drops: { heart: 0.1, key: 0.05 },
  behaviour: vault('square-punch', chase({})),
  model: perfectionismLight,
  joints: perfectionismJoints,
  motion: perfectionismMotion,
  surface: '01L',
});

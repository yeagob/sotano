import { impulseJoints, impulseLight, impulseMotion } from './impulse-light';
import { leap } from '../../enemies/behaviours';
import { defineEnemy } from '../../enemies/types';

export default defineEnemy({
  id: 'impulse',
  name: 'Impulse',
  pattern: 'Acting before thinking',
  hp: 16,
  speed: 1.4,
  size: [0.22, 0.6],
  contactDamage: 3,
  cost: 1,
  minFloor: 1,
  maxFloor: 2,
  drops: { heart: 0.06 },
  breaks: { tier: 0, power: 6 },
  climber: true,
  behaviour: leap({ every: 2.2, range: 6, crouch: 0.6, air: 0.7, commitAir: 0.82, reach: 1.1, damage: 4 }),
  model: impulseLight,
  joints: impulseJoints,
  motion: impulseMotion,
  surface: '01L',
});

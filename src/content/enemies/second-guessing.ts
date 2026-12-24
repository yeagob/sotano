import { commitment } from '../../enemies/commitment';
import { secondGuessingLight } from './second-guessing-light';
import { chase } from '../../enemies/behaviours';
import { defineEnemy } from '../../enemies/types';

export default defineEnemy({
  id: 'second-guessing',
  name: 'Insecurity',
  pattern: 'Wait, are you really sure?',
  hp: 52,
  speed: 1.7,
  size: [0.34, 1.6],
  contactDamage: 4,
  cost: 2,
  minFloor: 3,
  maxFloor: 7,
  drops: { heart: 0.1, key: 0.05, bomb: 0.06 },
  behaviour: commitment('hesitate-twice', chase({ lunge: 1.5, hesitate: { every: 1.2, pause: 0.8 }, reach: 0.5 })),
  elements: { water: { path: 'avoid', speed: 0.35 } },
  model: secondGuessingLight,
  surface: '01L',
});

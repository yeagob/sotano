import { pal } from '../palette';
import { leap } from '../../enemies/behaviours';
import { defineEnemy, TX } from '../../enemies/types';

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
  model: [
    { size: [7 * TX, 6 * TX, 6 * TX], pos: [0, 6 * TX, 0], color: pal('husk.panic.base'), name: 'body' },
    { size: [6 * TX, 4 * TX, 0.5 * TX], pos: [0, 6 * TX, 3.25 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-1.5 * TX, 6 * TX, 3.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [1.5 * TX, 6 * TX, 3.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 6 * TX, 3 * TX], pos: [-4 * TX, 3.5 * TX, 0], color: pal('husk.panic.hi'), rot: [0, 0, 0.62], name: 'legL' },
    { size: [4 * TX, 2 * TX, 4 * TX], pos: [-4 * TX, TX, TX], color: pal('cold.dim') },
    { size: [3 * TX, TX, 3 * TX], pos: [-2 * TX, 9 * TX, 0], color: pal('cold.rim'), rot: [0, 0, -0.42] },
    { size: [2 * TX, 6 * TX, 3 * TX], pos: [4 * TX, 3.5 * TX, 0], color: pal('husk.panic.hi'), rot: [0, 0, -0.62], name: 'legR' },
    { size: [4 * TX, 2 * TX, 4 * TX], pos: [4 * TX, TX, TX], color: pal('cold.dim') },
    { size: [3 * TX, TX, 3 * TX], pos: [2 * TX, 9 * TX, 0], color: pal('cold.rim'), rot: [0, 0, 0.42] },
  ],
});

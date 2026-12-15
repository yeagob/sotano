import { commitment } from '../../enemies/commitment';
import { pal } from '../palette';
import { chase } from '../../enemies/behaviours';
import { defineEnemy, TX } from '../../enemies/types';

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
  model: [
    { size: [9 * TX, 12 * TX, 6 * TX], pos: [0, 6 * TX, 0], color: pal('husk.doubt.dark') },
    { size: [9 * TX, 8 * TX, 7 * TX], pos: [TX, 14 * TX, 0], color: pal('husk.doubt.hi'), rot: [0, 0, 0.1], name: 'head' },
    { size: [7 * TX, 4 * TX, 0.5 * TX], pos: [0, 0, 4.25 * TX], color: pal('ink.void'), rot: [0, 0, -0.1], parent: 'head' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-1.5 * TX, 0.25 * TX, 4.75 * TX], color: pal('cold.white'), rot: [0, 0, -0.1], glow: true, name: 'tell', parent: 'head' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [2.5 * TX, -0.25 * TX, 4.75 * TX], color: pal('cold.white'), rot: [0, 0, -0.1], glow: true, name: 'tell', parent: 'head' },
    { size: [2 * TX, 10 * TX, 3 * TX], pos: [-5 * TX, 9 * TX, TX], color: pal('husk.doubt.base'), rot: [0, 0, 0.12], name: 'armL' },
    { size: [7 * TX, 2 * TX, 2 * TX], pos: [-3 * TX, 9 * TX, 3 * TX], color: pal('cold.dim'), rot: [0, 0, -0.84] },
    { size: [2 * TX, 6 * TX, 3 * TX], pos: [-3 * TX, 20 * TX, 0], color: pal('cold.rim') },
    { size: [4 * TX, 2 * TX, 3 * TX], pos: [-4 * TX, 23 * TX, 0], color: pal('cold.rim') },
    { size: [2 * TX, 10 * TX, 3 * TX], pos: [5 * TX, 9 * TX, TX], color: pal('husk.doubt.base'), rot: [0, 0, -0.12], name: 'armR' },
    { size: [7 * TX, 2 * TX, 2 * TX], pos: [3 * TX, 9 * TX, 5 * TX], color: pal('cold.dim'), rot: [0, 0, 0.84] },
    { size: [2 * TX, 6 * TX, 3 * TX], pos: [3 * TX, 22 * TX, 0], color: pal('cold.rim') },
    { size: [4 * TX, 2 * TX, 3 * TX], pos: [4 * TX, 25 * TX, 0], color: pal('cold.rim') },
  ],
});

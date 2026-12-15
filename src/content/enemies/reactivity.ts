import { commitment } from '../../enemies/commitment';
import { pal } from '../palette';
import { charge } from '../../enemies/behaviours';
import { defineEnemy, TX } from '../../enemies/types';

export default defineEnemy({
  id: 'reactivity',
  name: 'Reactivity',
  pattern: 'How dare you!',
  hp: 48,
  speed: 1,
  size: [0.42, 0.9],
  contactDamage: 4,
  cost: 3,
  minFloor: 5,
  maxFloor: 6,
  drops: { heart: 0.1, bomb: 0.1 },
  breaks: { tier: 1, power: 6 },
  behaviour: commitment('snap-back', charge({ aim: 0.7, speed: 4.8, run: 1.8, stun: 1.5, range: 9, cooldown: 1.2 })),
  model: [
    { size: [12 * TX, 8 * TX, 10 * TX], pos: [0, 6 * TX, 0], color: pal('husk.panic.hi'), name: 'body' },
    { size: [8 * TX, 4 * TX, 6 * TX], pos: [0, 10 * TX, 0], color: pal('husk.panic.base') },
    { size: [12 * TX, 2 * TX, 4 * TX], pos: [0, 5 * TX, 4 * TX], color: pal('cold.dim') },
    { size: [4 * TX, 4 * TX, 0.5 * TX], pos: [0, 8 * TX, 6.25 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [0, 8 * TX, 6.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [3 * TX, 3 * TX, 6 * TX], pos: [-5 * TX, 1.5 * TX, 0], color: pal('husk.panic.base'), rot: [0, 0, -0.06], name: 'legL' },
    { size: [4 * TX, 5 * TX, 4 * TX], pos: [-5 * TX, 9 * TX, 4 * TX], color: pal('husk.doubt.hi'), rot: [0, 0, -0.44] },
    { size: [6 * TX, 2 * TX, 3 * TX], pos: [-4 * TX, 11 * TX, 5 * TX], color: pal('cold.rim'), rot: [0, 0, -0.36] },
    { size: [3 * TX, 3 * TX, 6 * TX], pos: [5 * TX, 1.5 * TX, 0], color: pal('husk.panic.base'), rot: [0, 0, 0.06], name: 'legR' },
    { size: [4 * TX, 5 * TX, 4 * TX], pos: [5 * TX, 9 * TX, 4 * TX], color: pal('husk.doubt.hi'), rot: [0, 0, 0.44] },
    { size: [6 * TX, 2 * TX, 3 * TX], pos: [4 * TX, 11 * TX, 5 * TX], color: pal('cold.rim'), rot: [0, 0, 0.36] },
  ],
});

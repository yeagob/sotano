import { pal } from '../palette';
import { emitter } from '../../enemies/behaviours';
import { defineEnemy, TX, type Enemy, type EnemyCtx } from '../../enemies/types';

const wall = (e: Enemy, ctx: EnemyCtx) => {
  if (e.tags.has('walled')) return;
  e.tags.add('walled');
  ctx.arena(e, 'ice');
};

export default defineEnemy({
  id: 'isolation',
  name: 'Isolation',
  pattern: 'Leave me alone.',
  hp: 72,
  speed: 0,
  size: [0.5, 1.2],
  contactDamage: 4,
  cost: 3,
  minFloor: 9,
  maxFloor: 9,
  drops: { heart: 0.1, key: 0.05 },
  behaviour: emitter({ every: 3, shot: wall }),
  model: [
    { size: [13 * TX, 17 * TX, 9 * TX], pos: [0, 9 * TX, 0], color: pal('cold.deep'), name: 'body' },
    { size: [8 * TX, 2 * TX, 8 * TX], pos: [0, 17 * TX, 0], color: pal('cold.rim') },
    { size: [4 * TX, 4 * TX, 0.5 * TX], pos: [0, 10 * TX, 5.25 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [0, 10 * TX, 5.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [4 * TX, 14 * TX, 7 * TX], pos: [-6 * TX, 7 * TX, 3 * TX], color: pal('cold.dim') },
    { size: [3 * TX, 12 * TX, 3 * TX], pos: [-4 * TX, 11 * TX, 5 * TX], color: pal('cold.rim') },
    { size: [3 * TX, 2 * TX, 3 * TX], pos: [-4 * TX, 17 * TX, 5 * TX], color: pal('cold.body') },
    { size: [3 * TX, 3 * TX, 6 * TX], pos: [-7 * TX, 15 * TX, 3 * TX], color: pal('cold.rim') },
    { size: [4 * TX, 14 * TX, 7 * TX], pos: [6 * TX, 7 * TX, 3 * TX], color: pal('cold.dim') },
    { size: [3 * TX, 12 * TX, 3 * TX], pos: [4 * TX, 11 * TX, 5 * TX], color: pal('cold.rim') },
    { size: [3 * TX, 2 * TX, 3 * TX], pos: [4 * TX, 17 * TX, 5 * TX], color: pal('cold.body') },
    { size: [3 * TX, 3 * TX, 6 * TX], pos: [7 * TX, 15 * TX, 3 * TX], color: pal('cold.rim') },
    { size: [10 * TX, 6 * TX, 7 * TX], pos: [0, 3 * TX, 4 * TX], color: pal('cold.rim') },
    { size: [9 * TX, TX, 7 * TX], pos: [0, 6 * TX, 4 * TX], color: pal('cold.body') },
  ],
});

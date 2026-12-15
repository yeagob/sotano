import { phrase, field } from '../../enemies/choreography';
import { pal } from '../palette';
import { chase } from '../../enemies/behaviours';
import { defineEnemy, TX, type Behaviour, type Enemy, type EnemyCtx } from '../../enemies/types';

const walk = chase({});

const freeze: Behaviour = {
  name: 'freeze',
  update(e: Enemy, ctx: EnemyCtx) {
    walk.update(e, ctx);
    e.clock += ctx.dt;
    if (e.clock >= 4.6) {
      e.clock = 0;
      ctx.strike(e, { lead: 0.8, live: 2.5, damage: 0, shape: { kind: 'field', x: e.body.x, y: e.body.y, z: e.body.z, r: 5, effect: 'slow', linger: 1.1 } });
    }
  },
};

export default defineEnemy({
  id: 'numbness',
  name: 'Apathy',
  pattern: 'I do not feel anything.',
  hp: 60,
  speed: 0.5,
  size: [0.4, 1.8],
  contactDamage: 4,
  cost: 3,
  minFloor: 9,
  maxFloor: 9,
  drops: { heart: 0.1, key: 0.06 },
  elements: { water: { path: 'cross', speed: 0.7 } },
  behaviour: phrase('numb-circle', freeze, {
    reach: 4.8, tell: 0.83, recover: 2.9, move: 'approach', queued: true,
    action(e, ctx, _, lead) {
      const { x, z } = e.body;
      field(e, ctx, x, z, lead, 2.4, 'slow', 1.4, 0, 0.85);
      field(e, ctx, x, z, lead + 0.6, 4.2, 'slow', 1.05, 0, 0.6);
    }
  }),
  model: [
    { size: [10 * TX, 24 * TX, 7 * TX], pos: [0, 13 * TX, 0], color: pal('paper.dark'), name: 'body' },
    { size: [8 * TX, 8 * TX, 6 * TX], pos: [0, 27 * TX, 0], color: pal('paper.base') },
    { size: [6 * TX, 4 * TX, 0.5 * TX], pos: [0, 27 * TX, 3.25 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-1.5 * TX, 27 * TX, 3.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [1.5 * TX, 27 * TX, 3.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [14 * TX, 3 * TX, 9 * TX], pos: [0, 23 * TX, TX], color: pal('cold.rim') },
    { size: [3 * TX, 17 * TX, 8 * TX], pos: [-5 * TX, 14 * TX, TX], color: pal('cold.dim') },
    { size: [2 * TX, 16 * TX, TX], pos: [-5 * TX, 16 * TX, 5 * TX], color: pal('cold.rim') },
    { size: [3 * TX, 6 * TX, 5 * TX], pos: [-3 * TX, 3 * TX, TX], color: pal('paper.base') },
    { size: [3 * TX, 17 * TX, 8 * TX], pos: [5 * TX, 14 * TX, TX], color: pal('cold.dim') },
    { size: [2 * TX, 16 * TX, TX], pos: [5 * TX, 16 * TX, 5 * TX], color: pal('cold.rim') },
    { size: [3 * TX, 6 * TX, 5 * TX], pos: [3 * TX, 3 * TX, TX], color: pal('paper.base') },
    { size: [2 * TX, 16 * TX, 2 * TX], pos: [-2 * TX, 14 * TX, 4 * TX], color: pal('paper.base') },
    { size: [2 * TX, 10 * TX, 2 * TX], pos: [TX, 17 * TX, 4 * TX], color: pal('paper.base') },
    { size: [14 * TX, 2 * TX, 10 * TX], pos: [0, TX, 0], color: pal('cold.rim') },
    { size: [6 * TX, TX, 0.5 * TX], pos: [0, 30 * TX, 3.25 * TX], color: pal('paper.hi') },
  ],
});

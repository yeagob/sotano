import { phrase, ring } from '../../enemies/choreography';
import { pal } from '../palette';
import { emitter } from '../../enemies/behaviours';
import { defineEnemy, TX, type Enemy, type EnemyCtx } from '../../enemies/types';

const pulse = (e: Enemy, ctx: EnemyCtx) => {
  ctx.strike(e, { lead: 0.8, live: 0.8, damage: 8, shape: { kind: 'ring', x: e.body.x, y: e.body.y, z: e.body.z, r: 0.6, grow: 5, width: 0.7, height: 1.4 } });
};

export default defineEnemy({
  id: 'dread',
  name: 'Dread',
  pattern: 'Something will go wrong.',
  hp: 80,
  speed: 0,
  size: [0.5, 0.5],
  contactDamage: 0,
  cost: 3,
  minFloor: 6,
  maxFloor: 9,
  drops: { heart: 0.08, key: 0.05 },
  behaviour: phrase('false-then-real', emitter({ every: 3, shot: pulse }), {
    reach: 8, tell: 1.1, recover: 2.05, move: 'stand', tellShape: 'double', queued: true,
    action(e, ctx, _, lead) {
      // The first glow is short and stays close. Only the second announced ring expands.
      ring(e, ctx, e.body.x, e.body.z, lead * 0.35, 0.7, 0, 0, 0.14);
      ring(e, ctx, e.body.x, e.body.z, lead, 0.8, 5, 8, 0.92, 1.2);
    }
  }),
  model: [
    { size: [8 * TX, 7 * TX, 8 * TX], pos: [0, 4 * TX, 0], color: pal('husk.panic.base'), name: 'body' },
    { size: [14 * TX, 4 * TX, 10 * TX], pos: [0, 2 * TX, 0], color: pal('husk.panic.hi') },
    { size: [6 * TX, 2 * TX, 6 * TX], pos: [0, 7 * TX, 0], color: pal('cold.rim') },
    { size: [4 * TX, 4 * TX, 0.5 * TX], pos: [0, 5 * TX, 5.25 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [0, 5 * TX, 5.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 5 * TX, 3 * TX], pos: [-6 * TX, 5 * TX, 0], color: pal('cold.dim'), rot: [0, 0, 0.28] },
    { size: [2 * TX, 4 * TX, 4 * TX], pos: [-9 * TX, 3 * TX, 0], color: pal('cold.rim'), rot: [0, 0, 0.35] },
    { size: [2 * TX, 5 * TX, 3 * TX], pos: [6 * TX, 5 * TX, 0], color: pal('cold.dim'), rot: [0, 0, -0.28] },
    { size: [2 * TX, 4 * TX, 4 * TX], pos: [9 * TX, 3 * TX, 0], color: pal('cold.rim'), rot: [0, 0, -0.35] },
    { size: [18 * TX, TX, 11 * TX], pos: [0, 0.5 * TX, 0], color: pal('husk.doubt.dark') },
  ],
});

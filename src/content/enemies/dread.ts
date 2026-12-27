import { phrase, ring } from '../../enemies/choreography';
import { dreadLight } from './dread-light';
import { emitter } from '../../enemies/behaviours';
import { defineEnemy, type Enemy, type EnemyCtx } from '../../enemies/types';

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
  model: dreadLight,
  surface: '01L',
});

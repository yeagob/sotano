import { phrase, field, owned } from '../../enemies/choreography';
import { paralysisLight } from './paralysis-light';
import { emitter } from '../../enemies/behaviours';
import { defineEnemy, type Enemy, type EnemyCtx } from '../../enemies/types';

const tether = (e: Enemy, ctx: EnemyCtx) => {
  ctx.strike(e, { lead: 0.6, live: 2.5, damage: 0, shape: { kind: 'pull', x: e.body.x, y: e.body.y, z: e.body.z, r: 7, force: 3 } });
  ctx.strike(e, { lead: 0.6, live: 2.5, damage: 0, shape: { kind: 'field', x: e.body.x, y: e.body.y, z: e.body.z, r: 3.8, effect: 'hold', linger: 0.9 } });
};

export default defineEnemy({
  id: 'paralysis',
  name: 'Paralysis',
  pattern: 'Do not move.',
  hp: 100,
  speed: 0,
  size: [0.4, 2.4],
  contactDamage: 0,
  cost: 3,
  minFloor: 6,
  maxFloor: 9,
  drops: { heart: 0.1, key: 0.05 },
  behaviour: phrase('anchor-knot', emitter({ every: 3, shot: tether }), {
    reach: 7, tell: 0.72, recover: 2, move: 'stand', queued: true,
    action(e, ctx, _, lead) {
      const { x, y, z } = e.body;
      owned(e, ctx, { lead, live: 1.2, damage: 0, screened: true,
        shape: { kind: 'pull', x, y, z, r: 6, force: 2.8 } });
      field(e, ctx, x, z, lead + 0.42, 2.65, 'hold', 1.35, 0, 0.85);
    }
  }),
  model: paralysisLight,
  surface: '01L',
});

import { phrase, field } from '../../enemies/choreography';
import { numbnessLight } from './numbness-light';
import { chase } from '../../enemies/behaviours';
import { defineEnemy, type Behaviour, type Enemy, type EnemyCtx } from '../../enemies/types';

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
  surface: '01L',
  model: numbnessLight,
});

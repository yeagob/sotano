import { phrase, lane } from '../../enemies/choreography';
import { comparisonLight } from './comparison-light';
import { defineEnemy, type Behaviour, type Enemy, type EnemyCtx } from '../../enemies/types';

const keep: Behaviour = {
  name: 'keep',
  update(e: Enemy, ctx: EnemyCtx) {
    const t = ctx.target(e);
    e.timer -= ctx.dt;
    if (!t) { e.wishX = 0; e.wishZ = 0; return; }
    const d = ctx.dist(e, t);
    const [dx, dz] = ctx.toward(e, t);
    if (d < 4) { e.wishX = -dx; e.wishZ = -dz; }
    else if (d > 6) { e.wishX = dx; e.wishZ = dz; }
    else { e.wishX = -dz * 0.5; e.wishZ = dx * 0.5; }
    if (e.timer <= 0) {
      e.timer = 2;
      const l = Math.hypot(t.x - e.body.x, t.z - e.body.z) || 1;
      ctx.bolt(e, (t.x - e.body.x) / l, (t.y + 1 - e.body.y) / l, (t.z - e.body.z) / l, 9, 4);
    }
  },
};

export default defineEnemy({
  id: 'comparison',
  name: 'Comparison',
  pattern: 'They are ahead of you.',
  hp: 60,
  speed: 1,
  size: [0.3, 2],
  contactDamage: 0,
  cost: 3,
  minFloor: 3,
  maxFloor: 6,
  drops: { heart: 0.08 },
  elements: { water: { path: 'avoid', speed: 0.4 } },
  behaviour: phrase('always-ahead', keep, {
    reach: 7.5, tell: 0.64, recover: 1.45, move: 'orbit', queued: true,
    action(e, ctx, { t }, lead) { lane(e, ctx, t, lead, 7.5, 4, 0.19); }
  }),
  model: comparisonLight,
  surface: '01L',
});

import { foot } from '../../enemies/choreography';
import { scarcityLight } from './scarcity-light';
import { flee } from '../../enemies/behaviours';
import { defineEnemy, type Behaviour, type Enemy, type EnemyCtx } from '../../enemies/types';

const run = flee({ hover: 0, scared: 7 });

const thief: Behaviour = {
  name: 'thief',
  update(e: Enemy, ctx: EnemyCtx) {
    if (e.faction !== 'projection') { run.update(e, ctx); return; }
    // Never reset the oldest prize's countdown on a new theft or on hit.
    if (ctx.steal(e)) ctx.cue(e, 'chirp');
    const p = ctx.prize(e);
    if (p) {
      const [wx, wz] = ctx.toward(e, p);
      e.wishX = wx; e.wishZ = wz;
      return;
    }
    if (!ctx.carried(e)) { run.update(e, ctx); return; }
    const t = ctx.target(e);
    if (!t || ctx.dist(e, t) > 5.5) { e.wishX = e.wishZ = 0; e.pulse = 0.45; return; }
    const [x, z] = ctx.toward(e, t);
    if (!foot(e, ctx, -x, -z, 1.3)) {
      const side = e.id % 2 ? 1 : -1;
      if (!foot(e, ctx, -z * side, x * side)) foot(e, ctx, z * side, -x * side);
    }
  },
};

export default defineEnemy({
  id: 'scarcity',
  name: 'Scarcity',
  pattern: 'There will not be enough',
  hp: 20,
  speed: 1.6,
  size: [0.24, 0.3],
  contactDamage: 0,
  cost: 2,
  minFloor: 3,
  maxFloor: 4,
  drops: { key: 0.6, bomb: 0.4, heart: 0.3 },
  climber: true,
  behaviour: thief,
  model: scarcityLight,
  surface: '01L',
});

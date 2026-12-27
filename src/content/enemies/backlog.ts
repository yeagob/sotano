import { twoCrates } from '../../enemies/variations';
import { backlogLight } from './backlog-light';
import { chase } from '../../enemies/behaviours';
import { defineEnemy, type Behaviour, type Enemy, type EnemyCtx } from '../../enemies/types';

const walk = chase({ hesitate: { every: 3, pause: 1 } });

const throwCrate: Behaviour = {
  name: 'throw',
  update(e: Enemy, ctx: EnemyCtx) {
    walk.update(e, ctx);
    e.clock += ctx.dt;
    const t = ctx.target(e);
    if (!t) { e.clock = 0; e.pulse = 0; return; }
    // A wobbling stack, then two distinct arcs. Sidestep the first; change course after the second.
    if (e.clock >= 2.3) e.pulse = Math.min(1, (e.clock - 2.3) / 0.7);
    if (e.clock >= 3 && e.clock - ctx.dt < 3) ctx.shootAt(e, t.x, t.y + 1, t.z);
    if (e.clock >= 3.55) {
      const dtLead = 0.28, limit = 1.4, vx = t.vx ?? 0, vz = t.vz ?? 0;
      const scale = Math.min(dtLead, limit / Math.max(0.001, Math.hypot(vx, vz)));
      ctx.shootAt(e, t.x + vx * scale, t.y + 1, t.z + vz * scale);
      e.clock = 0; e.pulse = 0;
    }
  },
};

export default defineEnemy({
  id: 'backlog',
  name: 'Diogenes',
  pattern: 'I will get to all of it. Later.',
  hp: 120,
  speed: 0.5,
  size: [0.5, 1.6],
  contactDamage: 4,
  cost: 4,
  minFloor: 5,
  maxFloor: 9,
  drops: { bomb: 0.2, key: 0.1, heart: 0.1 },
  behaviour: twoCrates(throwCrate),
  model: backlogLight,
  surface: '01L',
});

import { owned } from '../../enemies/choreography';
import { cravingJoints, cravingLight, cravingMotion } from './craving-light';
import { defineEnemy, type Behaviour, type Enemy, type EnemyCtx } from '../../enemies/types';

const craving: Behaviour = {
  name: 'craving',
  update(e: Enemy, ctx: EnemyCtx) {
    const t = ctx.target(e);
    e.timer -= ctx.dt;
    e.clock += ctx.dt;
    if (!t) { e.wishX = 0; e.wishZ = 0; return; }
    const d = ctx.dist(e, t);
    const [dx, dz] = ctx.toward(e, t);
    if (e.clock >= 4) {
      e.clock = 0;
      ctx.strike(e, { lead: 0.8, live: 2.5, damage: 0, shape: { kind: 'pull', x: e.body.x, y: e.body.y, z: e.body.z, r: 5, force: 3 } });
    }
    if (d < 2.2) { e.wishX = -dx; e.wishZ = -dz; }
    else if (d > 4.5) { e.wishX = dx; e.wishZ = dz; }
    else { e.wishX = -dz * 0.7; e.wishZ = dx * 0.7; }
    // the breathing runs on `timer`, which never resets: `clock` snaps to 0 at each wind and on each hit,
    // and a pulse driven by it jumps once every few seconds
    e.pulse = 0.2 + 0.2 * Math.sin(e.timer * 3);
  },
};

export default defineEnemy({
  id: 'craving',
  name: 'Craving',
  pattern: 'Wanting that never fills',
  hp: 18,
  speed: 1.2,
  size: [0.3, 1.1],
  contactDamage: 3,
  cost: 2,
  minFloor: 1,
  maxFloor: 2,
  drops: { bomb: 0.1, key: 0.05 },
  behaviour: {
    name: 'empty-bowl',
    update(e, ctx) {
      if (e.faction !== 'projection') {
        if (e.ghost) { e.ghost = false; e.flyY = -1; e.timer = 0; }
        craving.update(e, ctx); return;
      }
      const t = ctx.target(e), b = e.body;
      e.ghost = true; e.armed = !!t;
      if (e.flyY < 0) e.flyY = b.y + 0.2;
      if (!t) { e.wishX = e.wishZ = e.pulse = 0; return; }
      const d = ctx.dist(e, t) || 1;
      e.wishX = (t.x - b.x) / d; e.wishZ = (t.z - b.z) / d;
      e.flyY = Math.max(0, t.y + 0.2);
      e.timer -= ctx.dt;
      e.act += ctx.dt;
      e.pulse = 0.2 + 0.2 * Math.sin(e.act * 3);
      if (e.timer <= 0 || !e.tags.has('inhaling')) {
        e.tags.add('inhaling');
        e.timer = 3.2;
        owned(e, ctx, { lead: 0.35, live: 2.85, damage: 0,
          shape: { kind: 'pull', x: b.x, y: b.y, z: b.z, r: 4, force: 18, follow: true } });
      }
    },
  },
  model: cravingLight,
  joints: cravingJoints,
  motion: cravingMotion,
  surface: '01L',
});

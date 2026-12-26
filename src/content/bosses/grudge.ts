import { grudgeJoints, grudgeLight, grudgeMotion } from './grudge-light';
import { charge, emitter, phased, wobble } from '../../enemies/behaviours';
import { evasive } from '../../enemies/evade';
import { defineEnemy, type Enemy, type EnemyCtx } from '../../enemies/types';

const surface = (e: Enemy, ctx: EnemyCtx) => {
  const [x0, z0, x1, z1] = ctx.bounds(e);
  const t = ctx.target(e);
  const far = t && Math.hypot(t.x - e.body.x, t.z - e.body.z) < 3;
  const x = x0 + wobble(e.id, e.seq, 1) * (x1 - x0), z = z0 + wobble(e.id, e.seq, 2) * (z1 - z0);
  ctx.strike(e, { lead: 0.9, live: 0.4, damage: 8, shape: { kind: 'ring', x, y: e.body.y, z, r: 0.4, grow: 3, width: 0.6, height: 1.4 } });
  if (!far) { e.body.x = x; e.body.z = z; }
  e.seq++;
};
const erupt = (e: Enemy, ctx: EnemyCtx) => {
  const [x0, z0, x1, z1] = ctx.bounds(e);
  for (let k = 0; k < 2; k++) {
    const x = x0 + wobble(e.id, e.seq, 3 + k) * (x1 - x0), z = z0 + wobble(e.id, e.seq, 5 + k) * (z1 - z0);
    ctx.strike(e, { lead: 1.1, live: 0.4, damage: 6, shape: { kind: 'ring', x, y: e.body.y, z, r: 0.5, grow: 3.5, width: 0.7, height: 1.6 } });
  }
  e.seq++;
};

export default defineEnemy({
  id: 'grudge',
  kind: 'boss',
  name: 'The Grudge',
  pattern: 'To never be hurt again',
  speed: 1.0,
  size: [1.3, 1.2],
  contactDamage: 8,
  breaks: { tier: 1, power: 6 },
  cost: 0,
  minFloor: 6,
  maxFloor: 6,
  // it dives into the mud and surfaces elsewhere, where the ground swells first
  behaviour: evasive(phased({
    arena: ['mud', 'surface'],
    phases: [
      emitter({ follow: { speed: 1.0, keep: 4 }, every: 3.5, shot: surface }),
      emitter({ follow: { speed: 1.0, keep: 4 }, every: 2.2, shot: erupt }),
      charge({ aim: 0.7, speed: 4.2, run: 1.6, stun: 1.6, range: 12, cooldown: 1.4 }),
    ],
  }), { kind: 'blink', dist: 7, tell: 0.4, seconds: 0.5, cooldown: 2.6 }),
  model: grudgeLight,
  joints: grudgeJoints,
  motion: grudgeMotion,
  surface: '01L',
});

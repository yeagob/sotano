import { manyFacesJoints, manyFacesLight, manyFacesMotion } from './many-faces-light';
import { emitter, phased, wobble } from '../../enemies/behaviours';
import { evasive } from '../../enemies/evade';
import { defineEnemy, type Enemy, type EnemyCtx } from '../../enemies/types';

const charm = (e: Enemy, ctx: EnemyCtx) => {
  const ids = ['doubt', 'critic', 'panic'];
  ctx.summon(e, [ids[Math.floor(wobble(e.id, e.seq, 1) * ids.length)]]);
  e.seq++;
};
const swap = (e: Enemy, ctx: EnemyCtx) => {
  const [x0, z0, x1, z1] = ctx.bounds(e);
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, r = Math.min(x1 - x0, z1 - z0) / 3;
  const a = wobble(e.id, e.seq, 2) * Math.PI * 2;
  e.body.x = cx + Math.cos(a) * r; e.body.z = cz + Math.sin(a) * r;
  ctx.strike(e, { lead: 0.7, live: 0.3, damage: 8, shape: { kind: 'ring', x: e.body.x, y: e.body.y, z: e.body.z, r: 0.5, grow: 3.5, width: 0.6, height: 1.5 } });
  e.seq++;
};

export default defineEnemy({
  id: 'many-faces',
  kind: 'boss',
  name: 'The Many Faces',
  pattern: 'To be loved',
  speed: 1.0,
  size: [1.6, 2.4],
  contactDamage: 8,
  breaks: { tier: 1, power: 6 },
  cost: 0,
  minFloor: 7,
  maxFloor: 8,
  // it turns away and shows another face from another side of you
  behaviour: evasive(phased({
    arena: ['faces', 'plain'],
    phases: [
      emitter({ follow: { speed: 1.0, keep: 5 }, every: 6, shot: charm }),
      emitter({ follow: { speed: 1.0, keep: 5 }, every: 3, shot: swap }),
      emitter({ follow: { speed: 1.0, keep: 5 }, every: 2.2, shot: (e, ctx) => ctx.strike(e, { lead: 0.6, live: 0.3, damage: 8, shape: { kind: 'ring', x: e.body.x, y: e.body.y, z: e.body.z, r: 0.5, grow: 4, width: 0.6, height: 1.5 } }) }),
    ],
  }), { kind: 'blink', dist: 6, tell: 0.35, seconds: 0.4, cooldown: 2.4 }),
  model: manyFacesLight,
  surface: '01L',
  joints: manyFacesJoints,
  motion: manyFacesMotion,
});

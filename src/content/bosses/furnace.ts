import { furnaceJoints, furnaceLight, furnaceMotion } from './furnace-light';
import { emitter, phased, wobble } from '../../enemies/behaviours';
import { evasive } from '../../enemies/evade';
import { defineEnemy, type Enemy, type EnemyCtx } from '../../enemies/types';

const blaze = (e: Enemy, ctx: EnemyCtx) => {
  const t = ctx.target(e);
  if (!t) return;
  for (let k = 0; k < 2; k++) {
    const a = wobble(e.id, e.seq, k) * Math.PI * 2, r = 1.5 + wobble(e.id, e.seq, k + 2) * 2;
    ctx.shootAt(e, t.x + Math.cos(a) * r, t.y, t.z + Math.sin(a) * r);
  }
  e.seq++;
};

export default defineEnemy({
  id: 'furnace',
  kind: 'boss',
  name: 'The Furnace',
  pattern: 'To be enough',
  speed: 0.8,
  size: [1.4, 2.6],
  contactDamage: 8,
  breaks: { tier: 1, power: 6 },
  cost: 0,
  minFloor: 7,
  maxFloor: 8,
  // it lurches aside on a gout of its own heat
  behaviour: evasive(phased({
    arena: ['fire', 'cool'],
    phases: [
      emitter({ follow: { speed: 0.8, keep: 4 }, every: 5, shot: (e, ctx) => ctx.strike(e, { lead: 0.9, live: 2.5, damage: 0, shape: { kind: 'pull', x: e.body.x, y: e.body.y, z: e.body.z, r: 6, force: 5 } }) }),
      emitter({ follow: { speed: 0.8, keep: 4 }, every: 1.8, shot: blaze }),
      emitter({ follow: { speed: 0.8, keep: 4 }, every: 2.4, shot: (e, ctx) => ctx.strike(e, { lead: 0.6, live: 0.3, damage: 8, shape: { kind: 'ring', x: e.body.x, y: e.body.y, z: e.body.z, r: 0.5, grow: 4, width: 0.6, height: 1.5 } }) }),
    ],
  }), { kind: 'dash', dist: 3.5, tell: 0.3, seconds: 0.45, cooldown: 2.4 }),
  model: furnaceLight,
  surface: '01L',
  joints: furnaceJoints,
  motion: furnaceMotion,
});

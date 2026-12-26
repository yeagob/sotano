import { impostorJoints, impostorLight, impostorMotion } from './impostor-light';
import { charge, emitter, phased, wobble } from '../../enemies/behaviours';
import { evasive } from '../../enemies/evade';
import { defineEnemy, type Enemy, type EnemyCtx } from '../../enemies/types';

const pretend = (e: Enemy, ctx: EnemyCtx) => {
  const ids = ['doubt', 'critic', 'panic'];
  ctx.summon(e, [ids[Math.floor(wobble(e.id, e.seq, 1) * ids.length)], ids[Math.floor(wobble(e.id, e.seq, 2) * ids.length)]]);
  e.seq++;
};

export default defineEnemy({
  id: 'impostor',
  kind: 'boss',
  name: 'The Impostor',
  pattern: 'The fear of being found out',
  speed: 1.6,
  size: [1.0, 2.6],
  contactDamage: 8,
  breaks: { tier: 1, power: 6 },
  cost: 0,
  minFloor: 7,
  maxFloor: 8,
  // found out, it is gone, and it is somewhere else, pretending it was always there
  behaviour: evasive(phased({
    arena: ['brass', 'frame'],
    phases: [
      charge({ aim: 0.7, speed: 4, run: 1.6, stun: 1.2, range: 10, cooldown: 1.4 }),
      emitter({ follow: { speed: 1.2, keep: 4 }, every: 6, shot: pretend }),
      emitter({ follow: { speed: 1.2, keep: 4 }, every: 2.4, shot: (e, ctx) => ctx.strike(e, { lead: 0.6, live: 0.3, damage: 8, shape: { kind: 'ring', x: e.body.x, y: e.body.y, z: e.body.z, r: 0.5, grow: 4, width: 0.6, height: 1.5 } }) }),
    ],
  }), { kind: 'blink', dist: 7, tell: 0.35, seconds: 0.45, cooldown: 2.2 }),
  model: impostorLight,
  joints: impostorJoints,
  motion: impostorMotion,
  surface: '01L',
});

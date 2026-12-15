import { phrase, field } from '../../enemies/choreography';
import { pal } from '../palette';
import { defineEnemy, TX, type Behaviour, type Enemy, type EnemyCtx } from '../../enemies/types';

const drain: Behaviour = {
  name: 'drain',
  update(e: Enemy, ctx: EnemyCtx) {
    const t = ctx.target(e);
    e.wishX = 0; e.wishZ = 0;
    e.clock += ctx.dt;
    if (e.clock >= 4) {
      e.clock = 0;
      ctx.strike(e, { lead: 0.4, live: 4, damage: 0, shape: { kind: 'field', x: e.body.x, y: e.body.y, z: e.body.z, r: 3, effect: 'mute' } });
    }
    if (t) {
      const [dx, dz] = ctx.toward(e, t);
      const d = ctx.dist(e, t);
      if (d < 5) { e.wishX = -dx * 0.6; e.wishZ = -dz * 0.6; }
    }
    e.pulse = 0.2;
  },
};

export default defineEnemy({
  id: 'cynicism',
  name: 'Cynicism',
  pattern: 'What is the point?',
  hp: 52,
  speed: 0.9,
  size: [0.3, 1.2],
  contactDamage: 0,
  cost: 3,
  minFloor: 9,
  maxFloor: 9,
  drops: { heart: 0.08, bomb: 0.06 },
  behaviour: phrase('closing-window', drain, {
    reach: 6, tell: 0.7, recover: 2.1, move: 'retreat', queued: true,
    action(e, ctx, { t }, lead) {
      const b = e.body, x = b.x + (t.x - b.x) * 0.62, z = b.z + (t.z - b.z) * 0.62;
      if (ctx.safe(e, x, b.y + 0.02, z)) field(e, ctx, x, z, lead, 1.8, 'mute', 1.6);
    }
  }),
  model: [
    { size: [9 * TX, 14 * TX, 7 * TX], pos: [0, 9 * TX, 0], color: pal('husk.doubt.dark'), name: 'body' },
    { size: [11 * TX, 4 * TX, 8 * TX], pos: [0, 16 * TX, 0], color: pal('husk.doubt.hi'), rot: [0, 0, -0.08] },
    { size: [11 * TX, TX, 8 * TX], pos: [0, 18 * TX, 0], color: pal('cold.dim'), rot: [0, 0, -0.08] },
    { size: [5 * TX, 5 * TX, TX], pos: [0, 12 * TX, 4 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, TX], pos: [0.5 * TX, 12 * TX, 5 * TX], color: pal('cold.dim'), glow: true, name: 'tell' },
    { size: [10 * TX, TX, 2 * TX], pos: [0, 7 * TX, 4 * TX], color: pal('cold.dim') },
    { size: [7 * TX, TX, 2 * TX], pos: [0, 5 * TX, 4 * TX], color: pal('cold.dim') },
    { size: [4 * TX, TX, 2 * TX], pos: [0, 3 * TX, 4 * TX], color: pal('cold.dim') },
    { size: [6 * TX, 2 * TX, 6 * TX], pos: [0, TX, 0], color: pal('husk.doubt.hi') },
  ],
});

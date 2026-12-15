import { phrase, field } from '../../enemies/choreography';
import { pal } from '../palette';
import { defineEnemy, TX, type Behaviour, type Enemy, type EnemyCtx } from '../../enemies/types';

const under: Behaviour = {
  name: 'under',
  update(e: Enemy, ctx: EnemyCtx) {
    e.wishX = 0; e.wishZ = 0;
    e.timer -= ctx.dt;
    const t = ctx.target(e);
    if (t && e.timer <= 0 && ctx.dist(e, t) < 5.5) {
      e.timer = 4;
      ctx.strike(e, { lead: 0.65, live: 2.8, damage: 0, shape: { kind: 'field', x: e.body.x, y: e.body.y, z: e.body.z, r: 4.5, effect: 'slow', linger: 0.65 } });
      e.pulse = 0.6;
    } else if (e.timer < -0.5) {
      e.pulse = 0.1;
    }
  },
};

export default defineEnemy({
  id: 'sulk',
  name: 'Sulk',
  pattern: 'Fine.',
  hp: 36,
  speed: 0,
  size: [0.6, 0.5],
  contactDamage: 0,
  cost: 2,
  minFloor: 5,
  maxFloor: 6,
  drops: { heart: 0.08 },
  elements: { water: { path: 'dwell', speed: 0.5 } },
  behaviour: phrase('resentful-puddle', under, {
    reach: 5.5, tell: 0.68, recover: 2.7, move: 'stand', queued: true,
    action(e, ctx, { t }, lead) {
      const b = e.body, x = b.x + (t.x - b.x) * 0.48, z = b.z + (t.z - b.z) * 0.48;
      if (ctx.safe(e, x, b.y + 0.02, z)) field(e, ctx, x, z, lead, 2, 'slow', 2.8);
    }
  }),
  model: [
    { size: [18 * TX, 6 * TX, 8 * TX], pos: [0, 3 * TX, 0], color: pal('husk.doubt.dark'), name: 'body' },
    { size: [13 * TX, 3 * TX, 5 * TX], pos: [0, 2 * TX, 3 * TX], color: pal('mat.loam.hi') },
    { size: [10 * TX, 2 * TX, 5 * TX], pos: [0, 3.5 * TX, 4 * TX], color: pal('husk.doubt.hi') },
    { size: [9 * TX, 4 * TX, 0.5 * TX], pos: [0, 5.5 * TX, 4.25 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-3 * TX, 5.5 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [3 * TX, 5.5 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [5 * TX, 6 * TX, 8 * TX], pos: [-7 * TX, 5 * TX, TX], color: pal('husk.doubt.base'), rot: [0, 0, 0.15] },
    { size: [7 * TX, 2 * TX, 2 * TX], pos: [-4 * TX, 8 * TX, 5 * TX], color: pal('cold.dim'), rot: [0, 0, -0.25] },
    { size: [5 * TX, 6 * TX, 8 * TX], pos: [7 * TX, 5 * TX, TX], color: pal('husk.doubt.base'), rot: [0, 0, -0.15] },
    { size: [7 * TX, 2 * TX, 2 * TX], pos: [4 * TX, 8 * TX, 5 * TX], color: pal('cold.dim'), rot: [0, 0, 0.25] },
  ],
});

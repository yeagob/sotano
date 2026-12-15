import { clearLine, field } from '../../enemies/choreography';
import { pal } from '../palette';
import { emitter } from '../../enemies/behaviours';
import { defineEnemy, TX, type Behaviour, type Enemy, type EnemyCtx } from '../../enemies/types';

const wall = (e: Enemy, ctx: EnemyCtx) => {
  if (e.tags.has('walled')) return;
  e.tags.add('walled');
  ctx.arena(e, 'ice');
};

const oldShelter = emitter({ every: 3, shot: wall });

const shelter: Behaviour = {
  name: 'shelter-not-cage',
  update(e, ctx) {
    if (e.faction !== 'projection') { if (e.state === 'ice-tell') e.state = 'move'; oldShelter.update(e, ctx); return; }
    const b = e.body, t = ctx.target(e);
    e.wishX = e.wishZ = 0;
    if (!t) { e.pulse = 0; e.state = 'move'; return; }
    e.timer -= ctx.dt;
    if (e.state === 'ice-tell') {
      e.pulse = 1 - e.timer / 1.05;
      if (e.timer > 0) return;
      e.state = 'move'; e.timer = 3.1; e.tags.add('walled');
      return;
    }
    const d = ctx.dist(e, t);
    if (e.timer > 0 || d > 7 || !clearLine(ctx, b, t)) return;
    if (!e.tags.has('walled')) {
      e.state = 'ice-tell'; e.timer = 1.05;
      ctx.cue(e, 'windup');
      const dx = (t.x - b.x) / (d || 1), dz = (t.z - b.z) / (d || 1);
      const x = b.x + dx * 1.4, z = b.z + dz * 1.4;
      for (const sign of [-1, 1]) {
        const px = x - dz * sign * 2.4, pz = z + dx * sign * 2.4;
        if (ctx.safe(e, px, b.y + 0.02, pz)) field(e, ctx, px, pz, 1.05, 1.15, 'slow', 2.7, 0, 0.45);
      }
    } else {
      e.timer = 3.3;
      field(e, ctx, b.x, b.z, 0.65, 1.75, 'slow', 1.6);
    }
  },
};

export default defineEnemy({
  id: 'isolation',
  name: 'Isolation',
  pattern: 'Leave me alone.',
  hp: 72,
  speed: 0,
  size: [0.5, 1.2],
  contactDamage: 4,
  cost: 3,
  minFloor: 9,
  maxFloor: 9,
  drops: { heart: 0.1, key: 0.05 },
  behaviour: shelter,
  model: [
    { size: [10 * TX, 14 * TX, 10 * TX], pos: [0, 7 * TX, 0], color: pal('cold.deep'), name: 'body' },
    { size: [12 * TX, 2 * TX, 12 * TX], pos: [0, 15 * TX, 0], color: pal('cold.rim') },
    { size: [4 * TX, 4 * TX, TX / 2], pos: [0, 9 * TX, 5.25 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, TX / 2], pos: [0, 9 * TX, 5.5 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  ],
});

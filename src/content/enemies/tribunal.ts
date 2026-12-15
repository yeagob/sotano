import { clearLine } from '../../enemies/choreography';
import { pal } from '../palette';
import { emitter } from '../../enemies/behaviours';
import { defineEnemy, TX, type Enemy, type EnemyCtx } from '../../enemies/types';

const volley = (e: Enemy, ctx: EnemyCtx) => {
  const t = ctx.target(e);
  if (!t) return;
  const post = e.seq % 3, x = e.body.x + (post - 1) * 2.5;
  const dx = t.x - x, dz = t.z - e.body.z, l = Math.hypot(dx, dz) || 1;
  ctx.bolt(e, dx / l, (t.y + 1 - e.body.y) / l, dz / l, 8, 4);
  e.seq++;
};

const oldVolley = emitter({ every: 1.2, shot: volley });
export default defineEnemy({
  id: 'tribunal',
  name: 'The Tribunal',
  pattern: 'We have all agreed.',
  hp: 144,
  speed: 0,
  size: [1.2, 2.2],
  contactDamage: 0,
  cost: 4,
  minFloor: 6,
  maxFloor: 9,
  drops: { heart: 0.1, key: 0.06, bomb: 0.08 },
  behaviour: {
    name: 'three-voices',
    update(e, ctx) {
      if (e.faction !== 'projection') { oldVolley.update(e, ctx); return; }
      const t = ctx.target(e);
      e.armed = false;
      e.timer -= ctx.dt;
      if (!t || ctx.dist(e, t) > 9) { e.seq = e.pulse = 0; e.timer = 0.3; return; }
      if (e.timer > 0) return;
      if (!clearLine(ctx, e.body, t)) { e.seq = e.pulse = 0; e.timer = 0.25; return; }
      if (!e.seq) {
        ctx.cue(e, 'windup'); e.pulse = 1; e.timer = 0.54; e.seq = 1;
        return;
      }
      // Each voice takes a fresh bearing; a released intention cannot turn.
      const b = e.body, dx = t.x - b.x, dy = t.y + 0.85 - (b.y + b.h * 0.6), dz = t.z - b.z;
      const length = Math.hypot(dx, dy, dz) || 1;
      ctx.bolt(e, dx / length, dy / length, dz / length, 8, 4);
      const done = e.seq === 3;
      e.seq = done ? 0 : e.seq + 1;
      e.timer = done ? 1.45 : 0.28;
      e.pulse = done ? 0 : 0.3 * e.seq;
    },
  },
  model: [
    { size: [36 * TX, 6 * TX, 9 * TX], pos: [0, 3 * TX, 0], color: pal('paper.dark'), name: 'body' },
    { size: [37 * TX, 2 * TX, 10 * TX], pos: [0, 7 * TX, 0], color: pal('paper.base') },
    { size: [6 * TX, 14 * TX, 6 * TX], pos: [-13 * TX, 13.5 * TX, 0], color: pal('paper.base') },
    { size: [10 * TX, 7 * TX, 7 * TX], pos: [-13 * TX, 23 * TX, 0], color: pal('paper.hi') },
    { size: [4 * TX, 4 * TX, 0.5 * TX], pos: [-13 * TX, 23 * TX, 3.75 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-13 * TX, 23 * TX, 4.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [12 * TX, 2 * TX, 8 * TX], pos: [-13 * TX, 27 * TX, 0], color: pal('paper.dark') },
    { size: [6 * TX, 22 * TX, 6 * TX], pos: [0, 17.5 * TX, 0], color: pal('paper.base') },
    { size: [10 * TX, 7 * TX, 7 * TX], pos: [0, 31 * TX, 0], color: pal('paper.hi') },
    { size: [4 * TX, 4 * TX, 0.5 * TX], pos: [0, 31 * TX, 3.75 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [0, 31 * TX, 4.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [12 * TX, 2 * TX, 8 * TX], pos: [0, 35 * TX, 0], color: pal('paper.dark') },
    { size: [6 * TX, 17 * TX, 6 * TX], pos: [13 * TX, 15 * TX, 0], color: pal('paper.base') },
    { size: [10 * TX, 7 * TX, 7 * TX], pos: [13 * TX, 26 * TX, 0], color: pal('paper.hi') },
    { size: [4 * TX, 4 * TX, 0.5 * TX], pos: [13 * TX, 26 * TX, 3.75 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [13 * TX, 26 * TX, 4.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [12 * TX, 2 * TX, 8 * TX], pos: [13 * TX, 30 * TX, 0], color: pal('paper.dark') },
  ],
});

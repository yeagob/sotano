import { phrase, field, clearLine } from '../../enemies/choreography';
import { pal } from '../palette';
import { emitter } from '../../enemies/behaviours';
import { defineEnemy, TX, type Enemy, type EnemyCtx } from '../../enemies/types';

const note = (e: Enemy, ctx: EnemyCtx) => {
  const t = ctx.target(e);
  if (!t) return;
  ctx.strike(e, { lead: 0.5, live: 8, damage: 0, shape: { kind: 'field', x: t.x, y: t.y, z: t.z, r: 1.2, effect: 'slow' } });
  ctx.shootAt(e, t.x, t.y, t.z);
};

export default defineEnemy({
  id: 'margin',
  name: 'The Margin',
  pattern: 'And another thing…',
  hp: 56,
  speed: 0,
  size: [0.3, 1.9],
  contactDamage: 0,
  cost: 2,
  minFloor: 3,
  maxFloor: 6,
  drops: { heart: 0.08, key: 0.05 },
  elements: { water: { path: 'avoid' } },
  behaviour: phrase('margin-note', emitter({ every: 3, shot: note }), {
    reach: 9, tell: 0.55, recover: 2.3, move: 'stand', queued: true,
    afterTell(e, ctx, { t, side }) {
      if (clearLine(ctx, e.body, t)) ctx.shootAt(e, t.x, t.y + 0.45, t.z);
      const now = ctx.target(e);
      if (!now) return;
      const vx = now.vx ?? 0, vz = now.vz ?? 0;
      const lead = Math.min(0.38, 1.5 / Math.max(0.01, Math.hypot(vx, vz)));
      const d = ctx.dist(e, now) || 1;
      const ahead = { x: now.x + vx * lead - side * (now.z - e.body.z) / d * 0.38,
        y: now.y, z: now.z + vz * lead + side * (now.x - e.body.x) / d * 0.38 };
      if (clearLine(ctx, e.body, ahead)) ctx.shootAt(e, ahead.x, ahead.y + 0.45, ahead.z);
    },
    action(e, ctx, { t, side }, lead) {
      const b = e.body, dx = t.x - b.x, dz = t.z - b.z, d = Math.hypot(dx, dz) || 1;
      const x = t.x - side * dz / d * 1.35, z = t.z + side * dx / d * 1.35;
      if (ctx.safe(e, x, b.y + 0.02, z)) field(e, ctx, x, z, lead, 1.05, 'slow', 2.6);
    }
  }),
  model: [
    { size: [8 * TX, 24 * TX, 5 * TX], pos: [0, 14 * TX, 0], color: pal('paper.base'), name: 'body' },
    { size: [10 * TX, 5 * TX, 5 * TX], pos: [-TX, 27 * TX, 0], color: pal('paper.hi') },
    { size: [2 * TX, 29 * TX, 2 * TX], pos: [-4 * TX, 15 * TX, 3 * TX], color: pal('paper.dark') },
    { size: [9 * TX, 4 * TX, 6 * TX], pos: [0, 2 * TX, 0], color: pal('paper.dark') },
    { size: [4 * TX, 4 * TX, 0.5 * TX], pos: [0, 27 * TX, 2.75 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [0, 27 * TX, 3.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [5 * TX, TX, 0.5 * TX], pos: [0.5 * TX, 8 * TX, 3 * TX], color: pal('ink.line') },
    { size: [3 * TX, 2 * TX, 3 * TX], pos: [4.5 * TX, 9 * TX, 0], color: pal('paper.dark') },
    { size: [5 * TX, TX, 0.5 * TX], pos: [0.5 * TX, 12 * TX, 3 * TX], color: pal('ink.line') },
    { size: [3 * TX, 2 * TX, 3 * TX], pos: [4.5 * TX, 13 * TX, 0], color: pal('paper.dark') },
    { size: [5 * TX, TX, 0.5 * TX], pos: [0.5 * TX, 16 * TX, 3 * TX], color: pal('ink.line') },
    { size: [3 * TX, 2 * TX, 3 * TX], pos: [4.5 * TX, 17 * TX, 0], color: pal('paper.dark') },
    { size: [5 * TX, TX, 0.5 * TX], pos: [0.5 * TX, 20 * TX, 3 * TX], color: pal('ink.line') },
    { size: [3 * TX, 2 * TX, 3 * TX], pos: [4.5 * TX, 21 * TX, 0], color: pal('paper.hi') },
    { size: [TX, 21 * TX, 0.5 * TX], pos: [-2 * TX, 15 * TX, 3 * TX], color: pal('ink.line') },
  ],
});

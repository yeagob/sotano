import { phrase, lane } from '../../enemies/choreography';
import { pal } from '../palette';
import { emitter } from '../../enemies/behaviours';
import { defineEnemy, TX, type Enemy, type EnemyCtx } from '../../enemies/types';

const rule = (e: Enemy, ctx: EnemyCtx) => {
  const t = ctx.target(e);
  if (!t) return;
  const along = Math.abs(t.x - e.body.x) >= Math.abs(t.z - e.body.z);
  const dx = along ? Math.sign(t.x - e.body.x) : 0, dz = along ? 0 : Math.sign(t.z - e.body.z);
  ctx.bolt(e, dx, 0, dz, 10, 4);
};

export default defineEnemy({
  id: 'shoulds',
  name: 'The Shoulds',
  pattern: 'I should… I should…',
  hp: 32,
  speed: 0,
  size: [0.3, 0.4],
  contactDamage: 0,
  cost: 2,
  minFloor: 5,
  maxFloor: 6,
  drops: { heart: 0.06, bomb: 0.06 },
  behaviour: phrase('fixed-rule', emitter({ every: 2.2, shot: rule }), {
    reach: 8.5, tell: 0.65, recover: 1.4, move: 'stand', queued: true,
    action(e, ctx, { t, seq }, lead) {
      const b = e.body;
      const aim = seq % 2 ? { x: b.x, y: b.y, z: b.z + (Math.sign(t.z - b.z) || 1) }
        : { x: b.x + (Math.sign(t.x - b.x) || 1), y: b.y, z: b.z };
      lane(e, ctx, aim, lead, 8.5, 4);
    }
  }),
  model: [
    { size: [4 * TX, 12 * TX, 4 * TX], pos: [0, 6 * TX, 0], color: pal('paper.dark'), name: 'body' },
    { size: [10 * TX, 2 * TX, 6 * TX], pos: [0, TX, 0], color: pal('paper.base') },
    { size: [13 * TX, 2 * TX, 4 * TX], pos: [0, 12 * TX, 0], color: pal('paper.base') },
    { size: [6 * TX, 5 * TX, 5 * TX], pos: [0, 9 * TX, 0], color: pal('paper.hi') },
    { size: [2 * TX, 4 * TX, 4 * TX], pos: [-5 * TX, 10 * TX, 0], color: pal('paper.base') },
    { size: [TX, 2 * TX, TX], pos: [-3 * TX, 12.5 * TX, 2 * TX], color: pal('ink.line') },
    { size: [2 * TX, 4 * TX, 4 * TX], pos: [5 * TX, 10 * TX, 0], color: pal('paper.base') },
    { size: [TX, 2 * TX, TX], pos: [3 * TX, 12.5 * TX, 2 * TX], color: pal('ink.line') },
    { size: [6 * TX, 4 * TX, 0.5 * TX], pos: [0, 9 * TX, 2.75 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-1.5 * TX, 9 * TX, 3.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [1.5 * TX, 9 * TX, 3.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  ],
});

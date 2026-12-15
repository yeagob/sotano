import { phrase, lane } from '../../enemies/choreography';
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
  behaviour: phrase('three-voices', emitter({ every: 1.2, shot: volley }), {
    reach: 9, tell: 0.54, recover: 1.45, move: 'stand', tellShape: 'double', queued: true,
    action(e, ctx, { t, seq }, lead) {
      const b = e.body, dx = t.x - b.x, dz = t.z - b.z, d = Math.hypot(dx, dz) || 1, offset = (seq % 3 - 1) * 1.8;
      lane(e, ctx, { x: t.x - dz / d * offset, y: t.y, z: t.z + dx / d * offset }, lead, 9, 4, 0.37);
    }
  }),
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

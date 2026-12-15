import { rewinds } from '../../enemies/variations';
import { pal } from '../palette';
import { phase } from '../../enemies/behaviours';
import { defineEnemy, TX, type Behaviour, type Enemy, type EnemyCtx } from '../../enemies/types';

const drift = phase({ hover: 1.2, speed: 0.9 });
const replay: Behaviour = {
  name: 'replay',
  update(e: Enemy, ctx: EnemyCtx) {
    drift.update(e, ctx);
    e.clock += ctx.dt;
    const t = ctx.target(e);
    if (e.clock >= 4 && t) {
      e.clock = 0;
      ctx.shootAt(e, t.x, t.y + 1, t.z);
    }
  },
};

export default defineEnemy({
  id: 'what-if',
  name: 'What If It Goes Wrong?',
  pattern: 'What if I had…',
  hp: 68,
  speed: 0.9,
  size: [0.32, 1.4],
  contactDamage: 4,
  cost: 3,
  minFloor: 9,
  maxFloor: 9,
  drops: { heart: 0.08, key: 0.06 },
  behaviour: rewinds(replay),
  model: [
    { size: [9 * TX, 10 * TX, 4 * TX], pos: [0, 16 * TX, 0], color: pal('paper.dark'), rot: [0, 0, 0.09], name: 'body' },
    { size: [9 * TX, 7 * TX, 5 * TX], pos: [TX, 20 * TX, TX], color: pal('paper.base'), rot: [0, 0, -0.05] },
    { size: [7 * TX, 4 * TX, 0.5 * TX], pos: [TX, 20 * TX, 3.75 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-1.5 * TX, 20 * TX, 4.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [2.5 * TX, 20 * TX, 4.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [3 * TX, 10 * TX, 4 * TX], pos: [-3 * TX, 13 * TX, TX], color: pal('paper.hi'), rot: [0, 0, -0.23] },
    { size: [3 * TX, 5 * TX, 4 * TX], pos: [-3 * TX, 7 * TX, TX], color: pal('paper.base'), rot: [0, 0, 0.39] },
    { size: [5 * TX, 3 * TX, 4 * TX], pos: [0, 4 * TX, TX], color: pal('paper.hi'), rot: [0, 0, 0.27] },
    { size: [2 * TX, 3 * TX, 4 * TX], pos: [3 * TX, 2 * TX, TX], color: pal('paper.hi') },
    { size: [3 * TX, 7 * TX, 4 * TX], pos: [2 * TX, 11 * TX, 0], color: pal('paper.base'), rot: [0, 0, 0.18] },
    { size: [3 * TX, 4 * TX, 4 * TX], pos: [3 * TX, 8 * TX, 0], color: pal('paper.dark'), rot: [0, 0, -0.15] },
    { size: [2 * TX, 3 * TX, 4 * TX], pos: [5 * TX, 5 * TX, 0], color: pal('paper.dark'), rot: [0, 0, 0.54] },
    { size: [7 * TX, 2 * TX, 5 * TX], pos: [-2 * TX, 24 * TX, 0], color: pal('paper.hi'), rot: [0, 0, 0.3] },
  ],
});

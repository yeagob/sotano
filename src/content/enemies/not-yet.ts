import { phrase } from '../../enemies/choreography';
import { pal } from '../palette';
import { chase } from '../../enemies/behaviours';
import { defineEnemy, TX, type Behaviour, type Enemy, type EnemyCtx } from '../../enemies/types';

const walk = chase({});

const mend: Behaviour = {
  name: 'mend',
  update(e: Enemy, ctx: EnemyCtx) {
    walk.update(e, ctx);
    e.timer -= ctx.dt;
    if (e.timer <= 0) {
      e.timer = 4;
      if (e.clock >= 4 && e.hp < e.maxHp) { e.hp = Math.min(e.maxHp, e.hp + 2); e.pulse = 0.6; }
    }
  },
};

export default defineEnemy({
  id: 'not-yet',
  name: 'Never Enough',
  pattern: 'Not yet. Not yet. Not yet.',
  hp: 80,
  speed: 0.7,
  size: [0.5, 1.6],
  contactDamage: 4,
  cost: 4,
  minFloor: 6,
  maxFloor: 9,
  armor: 0.7,
  drops: { heart: 0.1, key: 0.06, bomb: 0.08 },
  behaviour: phrase('breath-before-mend', mend, {
    reach: 5, tell: 0.98, recover: 2.8, move: 'approach', keepsClock: true,
    action(e) { if (e.clock >= 3 && e.hp < e.maxHp) e.hp = Math.min(e.maxHp, e.hp + 2); }
  }),
  model: [
    { size: [15 * TX, 24 * TX, 7 * TX], pos: [0, 14 * TX, 0], color: pal('paper.dark'), name: 'body' },
    { size: [13 * TX, 7 * TX, 7 * TX], pos: [0, 24 * TX, TX], color: pal('paper.base') },
    { size: [7 * TX, 4 * TX, 0.5 * TX], pos: [0, 24 * TX, 4.75 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-2 * TX, 24 * TX, 5.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [2 * TX, 24 * TX, 5.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [4 * TX, 4 * TX, 5 * TX], pos: [-3 * TX, 2 * TX, 0], color: pal('husk.doubt.dark') },
    { size: [3 * TX, 5 * TX, 6 * TX], pos: [-6 * TX, 26 * TX, 0], color: pal('paper.hi') },
    { size: [4 * TX, 4 * TX, 5 * TX], pos: [3 * TX, 2 * TX, 0], color: pal('husk.doubt.dark') },
    { size: [3 * TX, 5 * TX, 6 * TX], pos: [6 * TX, 28 * TX, 0], color: pal('paper.hi') },
    { size: [4 * TX, 4 * TX, 2 * TX], pos: [-5 * TX, 6 * TX, 4 * TX], color: pal('paper.base') },
    { size: [4 * TX, 4 * TX, 2 * TX], pos: [0, 6 * TX, 4 * TX], color: pal('paper.base') },
    { size: [4 * TX, 4 * TX, 2 * TX], pos: [5 * TX, 6 * TX, 4 * TX], color: pal('paper.base') },
    { size: [4 * TX, 4 * TX, 2 * TX], pos: [-5 * TX, 11 * TX, 4 * TX], color: pal('paper.base') },
    { size: [4 * TX, 4 * TX, 2 * TX], pos: [0, 11 * TX, 4 * TX], color: pal('paper.base') },
    { size: [4 * TX, 4 * TX, 2 * TX], pos: [5 * TX, 11 * TX, 4 * TX], color: pal('paper.base') },
    { size: [4 * TX, 4 * TX, 2 * TX], pos: [-5 * TX, 16 * TX, 4 * TX], color: pal('paper.base') },
    { size: [4 * TX, 4 * TX, 2 * TX], pos: [0, 16 * TX, 4 * TX], color: pal('paper.base') },
    { size: [4 * TX, 4 * TX, 2 * TX], pos: [5 * TX, 16 * TX, 4 * TX], color: pal('ink.void') },
    { size: [4 * TX, 4 * TX, 2 * TX], pos: [10 * TX, 18 * TX, 4 * TX], color: pal('paper.hi'), rot: [0, 0, 0.25] },
    { size: [6 * TX, TX, 0.5 * TX], pos: [0, 28 * TX, TX], color: pal('paper.hi') },
  ],
});

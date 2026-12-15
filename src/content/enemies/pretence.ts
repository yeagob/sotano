import { commitment } from '../../enemies/commitment';
import { pal } from '../palette';
import { chase } from '../../enemies/behaviours';
import { defineEnemy, TX, type Behaviour, type Enemy, type EnemyCtx } from '../../enemies/types';

const walk = chase({ lunge: 1.4 });

const smile: Behaviour = {
  name: 'smile',
  update(e: Enemy, ctx: EnemyCtx) {
    if (e.hidden) {
      e.wishX = 0; e.wishZ = 0;
      const you = ctx.near(e);
      if (you && Math.hypot(you.x - e.body.x, you.z - e.body.z) < 2.2) { ctx.hide(e, false); e.clock = 0; }
      return;
    }
    walk.update(e, ctx);
  },
};

export default defineEnemy({
  id: 'pretence',
  name: 'Pretence',
  pattern: 'I am fine.',
  hp: 32,
  speed: 1.7,
  size: [0.32, 0.9],
  contactDamage: 6,
  cost: 3,
  minFloor: 7,
  maxFloor: 8,
  drops: { heart: 0.1, key: 0.06 },
  behaviour: commitment('false-face', smile),
  model: [
    { size: [7 * TX, 11 * TX, 6 * TX], pos: [0, 6 * TX, 0], color: pal('husk.doubt.dark'), name: 'body' },
    { size: [9 * TX, 7 * TX, 7 * TX], pos: [-0.5 * TX, 11 * TX, 0], color: pal('husk.doubt.hi'), rot: [0, 0, -0.1] },
    { size: [6 * TX, 4 * TX, 0.5 * TX], pos: [-2 * TX, 11 * TX, 4.25 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-3.5 * TX, 11 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-0.5 * TX, 11 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 3 * TX, 3 * TX], pos: [-2 * TX, TX, 0], color: pal('husk.doubt.base'), rot: [0, 0, -0.08], name: 'legL' },
    { size: [2 * TX, 3 * TX, 3 * TX], pos: [2 * TX, TX, 0], color: pal('husk.doubt.base'), rot: [0, 0, 0.08], name: 'legR' },
    { size: [7 * TX, 8 * TX, TX], pos: [3.5 * TX, 9 * TX, 5 * TX], color: pal('paper.base'), rot: [0, 0, -0.28] },
    { size: [5 * TX, TX, 0.5 * TX], pos: [3.25 * TX, 10 * TX, 5.75 * TX], color: pal('ink.line'), rot: [0, 0, -0.28] },
    { size: [3 * TX, TX, 0.5 * TX], pos: [2.5 * TX, 7 * TX, 5.75 * TX], color: pal('ink.line'), rot: [0, 0, -0.28] },
    { size: [TX, TX, 0.5 * TX], pos: [0.5 * TX, 8.5 * TX, 5.75 * TX], color: pal('ink.line'), rot: [0, 0, -0.28] },
    { size: [TX, TX, 0.5 * TX], pos: [4.5 * TX, 7.5 * TX, 5.75 * TX], color: pal('ink.line'), rot: [0, 0, -0.28] },
    { size: [2 * TX, 6 * TX, 3 * TX], pos: [5 * TX, 5 * TX, 4.5 * TX], color: pal('cold.dim'), rot: [0, 0, 0.13], name: 'armR' },
  ],
});

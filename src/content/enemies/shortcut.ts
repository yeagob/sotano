import { pal } from '../palette';
import { overhead } from '../../enemies/overhead';
import { flee } from '../../enemies/behaviours';
import { defineEnemy, TX, type Behaviour, type Enemy, type EnemyCtx } from '../../enemies/types';

const run = flee({ hover: 0, scared: 5 });

const way: Behaviour = {
  name: 'way',
  update(e: Enemy, ctx: EnemyCtx) {
    e.clock += ctx.dt;
    const you = ctx.target(e);
    const near = !!you && ctx.dist(e, you) < 6.5;
    if (overhead(e, ctx, near)) return;
    run.update(e, ctx);
    if (near && e.clock >= 4 && (e.body.onGround || e.faction === 'self')) {
      e.clock = 0;
      ctx.strike(e, { lead: 0.75, live: 1.05, damage: 6, shape: { kind: 'ring', x: e.body.x, y: e.body.y, z: e.body.z, r: 0.5, grow: 4.8, width: 0.55, height: 0.85 } });
    }
  },
};

export default defineEnemy({
  id: 'shortcut',
  name: 'The Easy Way Out',
  pattern: 'There is an easier way.',
  hp: 18,
  speed: 1.8,
  size: [0.24, 0.4],
  contactDamage: 0,
  cost: 2,
  minFloor: 7,
  maxFloor: 8,
  drops: { key: 0.1, bomb: 0.1 },
  climber: true,
  behaviour: way,
  model: [
    { size: [6 * TX, 8 * TX, 6 * TX], pos: [0, 4 * TX, 0], color: pal('husk.panic.dark'), name: 'body' },
    { size: [4 * TX, 2 * TX, 4 * TX], pos: [0, 9 * TX, 0], color: pal('husk.panic.hi') },
    { size: [2 * TX, 2 * TX, TX / 2], pos: [-1 * TX, 6 * TX, 3.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 2 * TX, TX / 2], pos: [1 * TX, 6 * TX, 3.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  ],
});

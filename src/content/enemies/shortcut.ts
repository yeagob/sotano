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
    { size: [7 * TX, 6 * TX, 5 * TX], pos: [TX, 5 * TX, 0], color: pal('husk.panic.base'), rot: [0, 0, -0.33], name: 'body' },
    { size: [6 * TX, 4 * TX, 0.5 * TX], pos: [1.5 * TX, 5 * TX, 3.25 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [0.5 * TX, 5 * TX, 3.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [3.5 * TX, 5 * TX, 3.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [5 * TX, 2 * TX, 3 * TX], pos: [-2 * TX, TX, 0], color: pal('husk.panic.hi'), rot: [0, 0, -0.15], name: 'legL' },
    { size: [3 * TX, 2 * TX, 3 * TX], pos: [4 * TX, TX, 0], color: pal('husk.panic.hi'), rot: [0, 0, -0.25], name: 'legR' },
    { size: [4 * TX, TX, 3 * TX], pos: [-3 * TX, 6 * TX, 0], color: pal('cold.dim'), rot: [0, 0, -0.33] },
    { size: [3 * TX, TX, 3 * TX], pos: [-2 * TX, 8 * TX, 0], color: pal('cold.rim'), rot: [0, 0, -0.33] },
  ],
});

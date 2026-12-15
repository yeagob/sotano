import { foot } from '../../enemies/choreography';
import { pal } from '../palette';
import { flee } from '../../enemies/behaviours';
import { defineEnemy, TX, type Behaviour, type Enemy, type EnemyCtx } from '../../enemies/types';

const run = flee({ hover: 0, scared: 7 });

const thief: Behaviour = {
  name: 'thief',
  update(e: Enemy, ctx: EnemyCtx) {
    if (ctx.carried(e) > 0) {
      if (e.faction !== 'projection') { run.update(e, ctx); return; }
      const t = ctx.target(e);
      if (!t || ctx.dist(e, t) > 5.5) { e.wishX = e.wishZ = 0; e.pulse = 0.45; return; }
      const [x, z] = ctx.toward(e, t);
      if (!foot(e, ctx, -x, -z, 1.3)) {
        const side = e.id % 2 ? 1 : -1;
        if (!foot(e, ctx, -z * side, x * side)) foot(e, ctx, z * side, -x * side);
      }
      return;
    }
    if (ctx.steal(e)) { e.wishX = 0; e.wishZ = 0; ctx.cue(e, 'chirp'); return; }
    const p = ctx.prize(e);
    if (!p) { run.update(e, ctx); return; }
    const [wx, wz] = ctx.toward(e, p);
    e.wishX = wx; e.wishZ = wz;
  },
};

export default defineEnemy({
  id: 'scarcity',
  name: 'Scarcity',
  pattern: 'There will not be enough',
  hp: 20,
  speed: 1.6,
  size: [0.24, 0.3],
  contactDamage: 0,
  cost: 2,
  minFloor: 3,
  maxFloor: 4,
  drops: { key: 0.6, bomb: 0.4, heart: 0.3 },
  climber: true,
  behaviour: thief,
  model: [
    { size: [8 * TX, 8 * TX, 8 * TX], pos: [0, 5 * TX, 0], color: pal('husk.panic.dark'), name: 'body' },
    { size: [6 * TX, 2 * TX, 6 * TX], pos: [0, 10 * TX, 0], color: pal('mat.crate.base') },
    { size: [3 * TX, 2 * TX, TX / 2], pos: [-2 * TX, 6 * TX, 4.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [3 * TX, 2 * TX, TX / 2], pos: [2 * TX, 6 * TX, 4.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  ],
});

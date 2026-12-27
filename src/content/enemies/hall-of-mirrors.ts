import { hallOfMirrorsLight } from './hall-of-mirrors-light';
import { emitter } from '../../enemies/behaviours';
import { defineEnemy, type Enemy, type EnemyCtx } from '../../enemies/types';

const bounce = (e: Enemy, ctx: EnemyCtx) => {
  const t = ctx.target(e);
  if (!t) return;
  if (e.faction === 'projection') {
    // One fixed reflection, never a tracking sweep. The shared line renderer supplies the
    // warning and the flash. A player can jump it, step aside or put a block in its path.
    const b = e.body, d = ctx.dist(e, t);
    if (d > 10 || Math.abs(t.y - b.y) > 1.5) return;
    const dx = d > 0.01 ? (t.x - b.x) / d : 1, dz = d > 0.01 ? (t.z - b.z) / d : 0;
    ctx.strike(e, { lead: 0.85, live: 0.16, damage: 4, shape: {
      kind: 'line', x0: b.x, z0: b.z, x1: b.x + dx * 10, z1: b.z + dz * 10,
      y: b.y, width: 0.23, clip: true,
    } });
    return;
  }
  for (const off of [-1, 0, 1]) {
    const x = e.body.x + off * 1.2, z = e.body.z - 0.3 * Math.abs(off);
    const dx = t.x - x, dz = t.z - z, l = Math.hypot(dx, dz) || 1;
    ctx.bolt(e, dx / l, (t.y + 1 - e.body.y) / l, dz / l, 8, 4);
  }
};

export default defineEnemy({
  id: 'hall-of-mirrors',
  name: 'The Hall of Mirrors',
  pattern: 'Everyone is ahead of you.',
  hp: 44,
  speed: 0,
  size: [1, 2],
  contactDamage: 0,
  cost: 5,
  minFloor: 7,
  maxFloor: 9,
  drops: { heart: 0.08, key: 0.06 },
  behaviour: emitter({ every: 2.6, shot: bounce }),
  model: hallOfMirrorsLight,
  surface: '01L',
});

import { pal } from '../palette';
import { emitter } from '../../enemies/behaviours';
import { defineEnemy, TX, type Enemy, type EnemyCtx } from '../../enemies/types';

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
  model: [
    { size: [31 * TX, 4 * TX, 8 * TX], pos: [0, 2 * TX, 0], color: pal('mat.obsidian.dark'), name: 'body' },
    { size: [9 * TX, 25 * TX, 7 * TX], pos: [-10 * TX, 13.5 * TX, 0], color: pal('mat.obsidian.hi') },
    { size: [7 * TX, 21 * TX, TX], pos: [-10 * TX, 13.5 * TX, 4 * TX], color: pal('mat.obsidian.dark') },
    { size: [9 * TX, TX, 7 * TX], pos: [-10 * TX, 26 * TX, 0], color: pal('cold.dim') },
    { size: [TX, 17 * TX, 0.5 * TX], pos: [-13 * TX, 14.5 * TX, 4.75 * TX], color: pal('cold.dim') },
    { size: [4 * TX, TX, 0.5 * TX], pos: [-9 * TX, 19 * TX, 4.75 * TX], color: pal('cold.rim'), rot: [0, 0, 0.6] },
    { size: [4 * TX, 2 * TX, 0.5 * TX], pos: [-10 * TX, 13 * TX, 5 * TX], color: pal('cold.dim') },
    { size: [2 * TX, 6 * TX, 0.5 * TX], pos: [-10 * TX, 9 * TX, 5 * TX], color: pal('cold.dim') },
    { size: [9 * TX, 32 * TX, 7 * TX], pos: [0, 17 * TX, 0], color: pal('mat.obsidian.hi') },
    { size: [7 * TX, 28 * TX, TX], pos: [0, 17 * TX, 4 * TX], color: pal('mat.obsidian.dark') },
    { size: [9 * TX, TX, 7 * TX], pos: [0, 33 * TX, 0], color: pal('cold.dim') },
    { size: [TX, 24 * TX, 0.5 * TX], pos: [-3 * TX, 18 * TX, 4.75 * TX], color: pal('cold.dim') },
    { size: [4 * TX, TX, 0.5 * TX], pos: [TX, 26 * TX, 4.75 * TX], color: pal('cold.rim'), rot: [0, 0, 0.6] },
    { size: [6 * TX, 4 * TX, 0.5 * TX], pos: [0, 16 * TX, 5.25 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-1.5 * TX, 16 * TX, 5.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [1.5 * TX, 16 * TX, 5.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [9 * TX, 25 * TX, 7 * TX], pos: [10 * TX, 13.5 * TX, 0], color: pal('mat.obsidian.hi') },
    { size: [7 * TX, 21 * TX, TX], pos: [10 * TX, 13.5 * TX, 4 * TX], color: pal('mat.obsidian.dark') },
    { size: [9 * TX, TX, 7 * TX], pos: [10 * TX, 26 * TX, 0], color: pal('cold.dim') },
    { size: [TX, 17 * TX, 0.5 * TX], pos: [7 * TX, 14.5 * TX, 4.75 * TX], color: pal('cold.dim') },
    { size: [4 * TX, TX, 0.5 * TX], pos: [11 * TX, 19 * TX, 4.75 * TX], color: pal('cold.rim'), rot: [0, 0, 0.6] },
    { size: [4 * TX, 2 * TX, 0.5 * TX], pos: [10 * TX, 13 * TX, 5 * TX], color: pal('cold.dim') },
    { size: [2 * TX, 6 * TX, 0.5 * TX], pos: [10 * TX, 9 * TX, 5 * TX], color: pal('cold.dim') },
  ],
});

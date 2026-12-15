import { twoCrates } from '../../enemies/variations';
import { pal } from '../palette';
import { chase } from '../../enemies/behaviours';
import { defineEnemy, TX, type Behaviour, type Enemy, type EnemyCtx } from '../../enemies/types';

const walk = chase({ hesitate: { every: 3, pause: 1 } });

const throwCrate: Behaviour = {
  name: 'throw',
  update(e: Enemy, ctx: EnemyCtx) {
    walk.update(e, ctx);
    e.clock += ctx.dt;
    const t = ctx.target(e);
    if (!t) { e.clock = 0; e.pulse = 0; return; }
    // A wobbling stack, then two distinct arcs. Sidestep the first; change course after the second.
    if (e.clock >= 2.3) e.pulse = Math.min(1, (e.clock - 2.3) / 0.7);
    if (e.clock >= 3 && e.clock - ctx.dt < 3) ctx.shootAt(e, t.x, t.y + 1, t.z);
    if (e.clock >= 3.55) {
      const dtLead = 0.28, limit = 1.4, vx = t.vx ?? 0, vz = t.vz ?? 0;
      const scale = Math.min(dtLead, limit / Math.max(0.001, Math.hypot(vx, vz)));
      ctx.shootAt(e, t.x + vx * scale, t.y + 1, t.z + vz * scale);
      e.clock = 0; e.pulse = 0;
    }
  },
};

export default defineEnemy({
  id: 'backlog',
  name: 'Diogenes',
  pattern: 'I will get to all of it. Later.',
  hp: 120,
  speed: 0.5,
  size: [0.5, 1.6],
  contactDamage: 4,
  cost: 4,
  minFloor: 5,
  maxFloor: 9,
  drops: { bomb: 0.2, key: 0.1, heart: 0.1 },
  behaviour: twoCrates(throwCrate),
  model: [
    { size: [13 * TX, 8 * TX, 6 * TX], pos: [-TX, 4 * TX, 0], color: pal('husk.doubt.base'), name: 'body' },
    { size: [14 * TX, TX, 7 * TX], pos: [-TX, 7 * TX, 0], color: pal('mat.crate.dark') },
    { size: [TX, 8 * TX, 0.5 * TX], pos: [-4.25 * TX, 4 * TX, 3.75 * TX], color: pal('mat.crate.base') },
    { size: [14 * TX, 6 * TX, 6 * TX], pos: [TX, 11 * TX, 0], color: pal('husk.doubt.dark'), rot: [0, 0, 0.02] },
    { size: [15 * TX, TX, 7 * TX], pos: [TX, 13.5 * TX, 0], color: pal('mat.crate.dark'), rot: [0, 0, 0.02] },
    { size: [TX, 6 * TX, 0.5 * TX], pos: [-2.5 * TX, 11 * TX, 3.75 * TX], color: pal('mat.crate.base'), rot: [0, 0, -0.02] },
    { size: [9 * TX, 6 * TX, 6 * TX], pos: [4 * TX, 17 * TX, 0], color: pal('husk.doubt.base'), rot: [0, 0, -0.14] },
    { size: [10 * TX, TX, 7 * TX], pos: [4 * TX, 19.5 * TX, 0], color: pal('mat.crate.dark'), rot: [0, 0, -0.14] },
    { size: [TX, 6 * TX, 0.5 * TX], pos: [1.75 * TX, 17 * TX, 3.75 * TX], color: pal('mat.crate.base'), rot: [0, 0, 0.14] },
    { size: [8 * TX, 6 * TX, 6 * TX], pos: [5 * TX, 23 * TX, 0], color: pal('mat.crate.dark'), rot: [0, 0, -0.1] },
    { size: [9 * TX, TX, 7 * TX], pos: [5 * TX, 25.5 * TX, 0], color: pal('mat.crate.dark'), rot: [0, 0, -0.1] },
    { size: [TX, 6 * TX, 0.5 * TX], pos: [3 * TX, 23 * TX, 3.75 * TX], color: pal('mat.crate.base'), rot: [0, 0, 0.1] },
    { size: [6 * TX, 6 * TX, 6 * TX], pos: [-4 * TX, 17 * TX, 0], color: pal('husk.doubt.base'), rot: [0, 0, 0.15] },
    { size: [7 * TX, TX, 7 * TX], pos: [-4 * TX, 19.5 * TX, 0], color: pal('mat.crate.dark'), rot: [0, 0, 0.15] },
    { size: [TX, 6 * TX, 0.5 * TX], pos: [-5.5 * TX, 17 * TX, 3.75 * TX], color: pal('mat.crate.base'), rot: [0, 0, -0.15] },
    { size: [8 * TX, 4 * TX, 0.5 * TX], pos: [-TX, 10.5 * TX, 4.25 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-3.5 * TX, 10.5 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [1.5 * TX, 10.5 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 10 * TX, 3 * TX], pos: [-7 * TX, 9 * TX, 3 * TX], color: pal('cold.dim'), rot: [0, 0, 0.25], name: 'armL' },
    { size: [5 * TX, 2 * TX, 2 * TX], pos: [-5 * TX, 5 * TX, 4 * TX], color: pal('cold.rim'), rot: [0, 0, -0.36] },
    { size: [2 * TX, 10 * TX, 3 * TX], pos: [7 * TX, 9 * TX, 3 * TX], color: pal('cold.dim'), rot: [0, 0, -0.25], name: 'armR' },
    { size: [5 * TX, 2 * TX, 2 * TX], pos: [5 * TX, 5 * TX, 4 * TX], color: pal('cold.rim'), rot: [0, 0, 0.36] },
    { size: [6 * TX, 3 * TX, 4 * TX], pos: [-6 * TX, 21 * TX, 0], color: pal('mat.crate.base'), rot: [0, 0, 0.28] },
  ],
});

import { owned } from '../../enemies/choreography';
import { pal } from '../palette';
import { defineEnemy, TX, type Behaviour, type Enemy, type EnemyCtx } from '../../enemies/types';

const craving: Behaviour = {
  name: 'craving',
  update(e: Enemy, ctx: EnemyCtx) {
    const t = ctx.target(e);
    e.timer -= ctx.dt;
    e.clock += ctx.dt;
    if (!t) { e.wishX = 0; e.wishZ = 0; return; }
    const d = ctx.dist(e, t);
    const [dx, dz] = ctx.toward(e, t);
    if (e.clock >= 4) {
      e.clock = 0;
      ctx.strike(e, { lead: 0.8, live: 2.5, damage: 0, shape: { kind: 'pull', x: e.body.x, y: e.body.y, z: e.body.z, r: 5, force: 3 } });
    }
    if (d < 2.2) { e.wishX = -dx; e.wishZ = -dz; }
    else if (d > 4.5) { e.wishX = dx; e.wishZ = dz; }
    else { e.wishX = -dz * 0.7; e.wishZ = dx * 0.7; }
    // the breathing runs on `timer`, which never resets: `clock` snaps to 0 at each wind and on each hit,
    // and a pulse driven by it jumps once every few seconds
    e.pulse = 0.2 + 0.2 * Math.sin(e.timer * 3);
  },
};

export default defineEnemy({
  id: 'craving',
  name: 'Craving',
  pattern: 'Wanting that never fills',
  hp: 18,
  speed: 1.2,
  size: [0.3, 1.1],
  contactDamage: 3,
  cost: 2,
  minFloor: 1,
  maxFloor: 2,
  drops: { bomb: 0.1, key: 0.05 },
  behaviour: {
    name: 'empty-bowl',
    update(e, ctx) {
      if (e.faction !== 'projection') {
        if (e.ghost) { e.ghost = false; e.flyY = -1; e.timer = 0; }
        craving.update(e, ctx); return;
      }
      const t = ctx.target(e), b = e.body;
      e.ghost = true; e.armed = !!t;
      if (e.flyY < 0) e.flyY = b.y + 0.2;
      if (!t) { e.wishX = e.wishZ = e.pulse = 0; return; }
      const d = ctx.dist(e, t) || 1;
      e.wishX = (t.x - b.x) / d; e.wishZ = (t.z - b.z) / d;
      e.flyY = Math.max(0, t.y + 0.2);
      e.timer -= ctx.dt;
      e.act += ctx.dt;
      e.pulse = 0.2 + 0.2 * Math.sin(e.act * 3);
      if (e.timer <= 0 || !e.tags.has('inhaling')) {
        e.tags.add('inhaling');
        e.timer = 3.2;
        owned(e, ctx, { lead: 0.35, live: 2.85, damage: 0,
          shape: { kind: 'pull', x: b.x, y: b.y, z: b.z, r: 4, force: 18, follow: true } });
      }
    },
  },
  model: [
    { size: [8 * TX, 15 * TX, 5 * TX], pos: [0, 9 * TX, -1.5 * TX], color: pal('husk.doubt.dark'), name: 'body' },
    { size: [10 * TX, 5 * TX, 7 * TX], pos: [0, 15 * TX, 0], color: pal('husk.doubt.hi') },
    { size: [7 * TX, 4 * TX, 0.5 * TX], pos: [0, 15 * TX, 3.75 * TX], color: pal('ink.void'), inlay: true },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-2 * TX, 15 * TX, 4.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [2 * TX, 15 * TX, 4.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [6.5 * TX, 9 * TX, 2.5 * TX], pos: [0, 7 * TX, 2 * TX], color: pal('ink.void') },
    { size: [2 * TX, 10 * TX, 2.5 * TX], pos: [-4 * TX, 7 * TX, 3 * TX], color: pal('cold.dim'), rot: [0, 0, 0.15], name: 'armL' },
    { size: [2 * TX, 4 * TX, 2.5 * TX], pos: [-5 * TX, 10.5 * TX, 3.5 * TX], color: pal('cold.rim'), rot: [0, 0, 0.45] },
    { size: [2 * TX, 10 * TX, 2.5 * TX], pos: [4 * TX, 7 * TX, 3 * TX], color: pal('cold.dim'), rot: [0, 0, -0.15], name: 'armR' },
    { size: [2 * TX, 4 * TX, 2.5 * TX], pos: [5 * TX, 10.5 * TX, 3.5 * TX], color: pal('cold.rim'), rot: [0, 0, -0.45] },
    { size: [7 * TX, 3 * TX, 6 * TX], pos: [0, 2 * TX, TX], color: pal('husk.doubt.hi') },
    { size: [5 * TX, TX, 0.5 * TX], pos: [0, 3 * TX, 4.25 * TX], color: pal('cold.rim') },
  ],
});

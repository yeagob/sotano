import { brake, clearLine, foot } from '../../enemies/choreography';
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

const rounds = new WeakMap<Enemy, { last: number; wait: number; patient?: Enemy; regen: number }>();
function mendWound(e: Enemy) {
  // Health ends at the midpoint. Never add love or erase love already earned.
  if (e.hp < e.maxHp) e.hp = Math.min(e.maxHp, e.hp + 2);
}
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
  behaviour: {
    name: 'breath-before-mend',
    update(e, ctx) {
      if (e.faction !== 'projection') { rounds.delete(e); mend.update(e, ctx); return; }
      let r = rounds.get(e);
      if (!r) { r = { last: -1, wait: 0, regen: 4 }; rounds.set(e, r); }
      r.regen -= ctx.dt;
      if (r.regen <= 0) { r.regen = 4; mendWound(e); }
      r.wait -= ctx.dt;
      if (r.wait <= 0) {
        const hurt = ctx.patients?.(e) ?? [];
        const last = r.last;
        r.patient = hurt.find(o => o.id !== last) ?? hurt[0];
        r.wait = 0.45;
      }
      const p = r.patient;
      if (!p || !p.alive || p.faction !== e.faction || p.room !== e.room || p.hp >= p.maxHp || p.hidden) {
        e.pulse = 0; walk.update(e, ctx); return;
      }
      const t = { id: p.id, x: p.body.x, y: p.body.y, z: p.body.z };
      if (ctx.dist(e, t) > 1.65 || Math.abs(t.y - e.body.y) > 1.6 || !clearLine(ctx, e.body, t)) {
        const [dx, dz] = ctx.toward(e, t);
        foot(e, ctx, dx, dz, 1.3); e.pulse = 0.2; return;
      }
      brake(e); e.pulse = 0.8;
      mendWound(p); r.last = p.id; r.patient = undefined; r.wait = 1.6;
      ctx.fx(t.x, t.y + 0.6, t.z, pal('cold.white'), 7, 1.2, 0.06);
    }
  },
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

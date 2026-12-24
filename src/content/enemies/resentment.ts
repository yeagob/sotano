import { grudgeTrail } from '../../enemies/variations';
import { resentmentLight } from './resentment-light';
import { chase } from '../../enemies/behaviours';
import { birthHp, defineEnemy, type Behaviour, type Enemy, type EnemyCtx } from '../../enemies/types';

const GROWTH_EVERY = 6;
const walk = chase({});

const grudge: Behaviour = {
  name: 'grudge',
  update(e: Enemy, ctx: EnemyCtx) {
    e.clock += ctx.dt;
    e.timer -= ctx.dt;
    if (e.timer <= 0) {
      e.timer = 1;
      ctx.strike(e, { lead: 0, live: 5, damage: 0, shape: { kind: 'field', x: e.body.x, y: e.body.y, z: e.body.z, r: 0.8, effect: 'slow' } });
    }
    if (e.clock >= GROWTH_EVERY && e.maxHp < birthHp(e.spec) * 2) {
      e.clock = 0;
      // it grows, and its bar keeps its place: love already given and harm already done stay the same share
      const grown = Math.min(birthHp(e.spec) * 2, e.maxHp * 1.2);
      e.hp *= grown / e.maxHp;
      e.maxHp = grown;
      e.pulse = 0.6;
    }
    walk.update(e, ctx);
  },
};

export default defineEnemy({
  id: 'resentment',
  name: 'Resentment',
  pattern: 'I will not forget',
  hp: 28,
  speed: 0.8,
  size: [0.38, 0.9],
  contactDamage: 4,
  cost: 2,
  minFloor: 3,
  maxFloor: 4,
  drops: { heart: 0.1 },
  behaviour: grudgeTrail(grudge),
  model: resentmentLight,
  surface: '01L',
});

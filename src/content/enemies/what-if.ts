import { rewinds } from '../../enemies/variations';
import { whatIfLight } from './what-if-light';
import { phase } from '../../enemies/behaviours';
import { defineEnemy, type Behaviour, type Enemy, type EnemyCtx } from '../../enemies/types';

const drift = phase({ hover: 1.2, speed: 0.9 });
const replay: Behaviour = {
  name: 'replay',
  update(e: Enemy, ctx: EnemyCtx) {
    drift.update(e, ctx);
    e.clock += ctx.dt;
    const t = ctx.target(e);
    if (e.clock >= 4 && t) {
      e.clock = 0;
      ctx.shootAt(e, t.x, t.y + 1, t.z);
    }
  },
};

export default defineEnemy({
  id: 'what-if',
  name: 'What If It Goes Wrong?',
  pattern: 'What if I had…',
  hp: 68,
  speed: 0.9,
  size: [0.32, 1.4],
  contactDamage: 4,
  cost: 3,
  minFloor: 9,
  maxFloor: 9,
  drops: { heart: 0.08, key: 0.06 },
  behaviour: rewinds(replay),
  surface: '01L',
  model: whatIfLight,
});

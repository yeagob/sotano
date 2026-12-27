import { commitment } from '../../enemies/commitment';
import { pretenceLight } from './pretence-light';
import { chase } from '../../enemies/behaviours';
import { defineEnemy, type Behaviour, type Enemy, type EnemyCtx } from '../../enemies/types';

const walk = chase({ lunge: 1.4 });

const smile: Behaviour = {
  name: 'smile',
  update(e: Enemy, ctx: EnemyCtx) {
    if (e.hidden) {
      e.wishX = 0; e.wishZ = 0;
      const you = ctx.near(e);
      if (you && Math.hypot(you.x - e.body.x, you.z - e.body.z) < 2.2) { ctx.hide(e, false); e.clock = 0; }
      return;
    }
    walk.update(e, ctx);
  },
};

export default defineEnemy({
  id: 'pretence',
  name: 'Pretence',
  pattern: 'I am fine.',
  hp: 32,
  speed: 1.7,
  size: [0.32, 0.9],
  contactDamage: 6,
  cost: 3,
  minFloor: 7,
  maxFloor: 8,
  drops: { heart: 0.1, key: 0.06 },
  behaviour: commitment('false-face', smile),
  model: pretenceLight,
  surface: '01L',
});

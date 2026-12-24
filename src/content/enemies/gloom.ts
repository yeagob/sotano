import { ceilingDrip } from '../../enemies/variations';
import { gloomLight } from './gloom-light';
import { wobble } from '../../enemies/behaviours';
import { defineEnemy, type Behaviour, type Enemy, type EnemyCtx } from '../../enemies/types';

const rain: Behaviour = {
  name: 'rain',
  update(e: Enemy, ctx: EnemyCtx) {
    if (e.flyY < 0) e.flyY = e.body.y + 3.2;
    const t = ctx.target(e);
    e.timer -= ctx.dt;
    if (e.timer <= 0) {
      e.timer = 0.7;
      e.seq++;
      if (t) {
        const a = wobble(e.id, e.seq, 1) * Math.PI * 2, r = 1 + wobble(e.id, e.seq, 2) * 5;
        ctx.shootAt(e, t.x + Math.cos(a) * r, t.y + 1, t.z + Math.sin(a) * r);
      }
    }
    e.wishX = 0; e.wishZ = 0;
    e.pulse = 0.3;
  },
};

export default defineEnemy({
  id: 'gloom',
  name: 'Despondency',
  pattern: 'Everything is grey',
  hp: 28,
  speed: 0.6,
  size: [0.6, 0.4],
  contactDamage: 0,
  cost: 2,
  minFloor: 3,
  maxFloor: 4,
  drops: { heart: 0.06, bomb: 0.05 },
  behaviour: ceilingDrip(rain),
  model: gloomLight,
  surface: '01L',
});

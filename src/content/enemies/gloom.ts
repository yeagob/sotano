import { ceilingDrip } from '../../enemies/variations';
import { pal } from '../palette';
import { wobble } from '../../enemies/behaviours';
import { defineEnemy, TX, type Behaviour, type Enemy, type EnemyCtx } from '../../enemies/types';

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
  model: [
    { size: [17 * TX, 4 * TX, 8 * TX], pos: [0, 5 * TX, 0], color: pal('husk.doubt.hi'), name: 'body' },
    { size: [9 * TX, 3 * TX, 6 * TX], pos: [-2 * TX, 7 * TX, 0], color: pal('cold.dim') },
    { size: [21 * TX, 3 * TX, 7 * TX], pos: [0, 3 * TX, 0], color: pal('husk.doubt.base') },
    { size: [7 * TX, 4 * TX, 0.5 * TX], pos: [0, 4 * TX, 4.25 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-2 * TX, 4 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [2 * TX, 4 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 2 * TX, 2 * TX], pos: [-7 * TX, TX, TX], color: pal('cold.rim') },
    { size: [2 * TX, 2 * TX, 2 * TX], pos: [-3 * TX, 0, TX], color: pal('cold.rim') },
    { size: [2 * TX, 2 * TX, 2 * TX], pos: [4 * TX, TX, TX], color: pal('cold.rim') },
    { size: [2 * TX, 2 * TX, 2 * TX], pos: [8 * TX, -TX, TX], color: pal('cold.rim') },
  ],
});

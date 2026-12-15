import { commitment } from '../../enemies/commitment';
import { pal } from '../palette';
import { chase } from '../../enemies/behaviours';
import { defineEnemy, TX, type Behaviour, type Enemy, type EnemyCtx } from '../../enemies/types';

const RUN = 8, SPENT = 3;
const walk = chase({});

const burn: Behaviour = {
  name: 'burn',
  update(e: Enemy, ctx: EnemyCtx) {
    if (e.state === 'spent') {
      e.wishX = 0; e.wishZ = 0;
      e.timer -= ctx.dt;
      e.pulse = 0.1;
      if (e.timer <= 0) { e.state = 'run'; e.clock = 0; e.speed = e.spec.speed * 0.8; }
      return;
    }
    e.clock += ctx.dt;
    e.speed = e.spec.speed * Math.min(3, 1 + 0.15 * e.clock);
    e.pulse = Math.min(1, e.clock / RUN);
    walk.update(e, ctx);
    if (e.clock >= RUN) {
      e.state = 'spent'; e.timer = SPENT; e.seq++;
      ctx.strike(e, { lead: 0.35, live: 2.2, damage: 0, shape: { kind: 'field', x: e.body.x, y: e.body.y, z: e.body.z, r: 2.8, effect: 'slow', linger: 0.85 } });
    }
  },
};

export default defineEnemy({
  id: 'burnout',
  name: 'Burnout',
  pattern: 'I cannot stop.',
  hp: 52,
  speed: 1.2,
  size: [0.3, 0.9],
  contactDamage: 4,
  cost: 3,
  minFloor: 7,
  maxFloor: 8,
  drops: { heart: 0.1, bomb: 0.08 },
  elements: { fire: { path: 'cross', harm: 0, speed: 1 }, lava: { path: 'avoid' } },
  behaviour: commitment('overheat', burn),
  model: [
    { size: [6 * TX, 9 * TX, 6 * TX], pos: [0, 7 * TX, 0], color: pal('husk.doubt.base'), rot: [0, 0, -0.19], name: 'body' },
    { size: [7 * TX, 5 * TX, 6 * TX], pos: [2 * TX, 11 * TX, 0], color: pal('husk.doubt.hi'), rot: [0, 0, -0.18], name: 'head' },
    { size: [6 * TX, 4 * TX, 0.5 * TX], pos: [2 * TX, 11 * TX, 3.75 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [0.5 * TX, 11 * TX, 4.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [3.5 * TX, 11 * TX, 4.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 7 * TX, 2 * TX], pos: [-4 * TX, 6 * TX, TX], color: pal('cold.dim'), rot: [0, 0, 0.55], name: 'armL' },
    { size: [2 * TX, 5 * TX, 3 * TX], pos: [-2 * TX, 2 * TX, 0], color: pal('husk.doubt.dark'), rot: [0, 0, 0.55], name: 'legL' },
    { size: [2 * TX, 7 * TX, 2 * TX], pos: [4 * TX, 6 * TX, TX], color: pal('cold.dim'), rot: [0, 0, -0.55], name: 'armR' },
    { size: [2 * TX, 5 * TX, 3 * TX], pos: [2 * TX, 2 * TX, 0], color: pal('husk.doubt.dark'), rot: [0, 0, -0.55], name: 'legR' },
    { size: [2 * TX, 5 * TX, 2 * TX], pos: [-3 * TX, 11 * TX, 0], color: pal('cold.rim'), rot: [0, 0, 0.65] },
    { size: [2 * TX, 2 * TX, 2 * TX], pos: [-5 * TX, 13 * TX, 0], color: pal('cold.dim') },
    { size: [3 * TX, TX, 0.5 * TX], pos: [0, 4 * TX, 3.25 * TX], color: pal('cold.body') },
  ],
});

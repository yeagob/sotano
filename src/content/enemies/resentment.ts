import { grudgeTrail } from '../../enemies/variations';
import { pal } from '../palette';
import { chase } from '../../enemies/behaviours';
import { birthHp, defineEnemy, TX, type Behaviour, type Enemy, type EnemyCtx } from '../../enemies/types';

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
  model: [
    { size: [11 * TX, 9 * TX, 7 * TX], pos: [0, 5 * TX, 0], color: pal('husk.doubt.dark'), name: 'body' },
    { size: [10 * TX, 6 * TX, 6 * TX], pos: [-TX, 10 * TX, 0], color: pal('husk.doubt.base') },
    { size: [7 * TX, 4 * TX, 0.5 * TX], pos: [-TX, 10 * TX, 3.25 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-3 * TX, 10 * TX, 3.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [TX, 10 * TX, 3.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [10 * TX, 2 * TX, 8 * TX], pos: [0, 6 * TX, TX], color: pal('husk.doubt.hi') },
    { size: [2 * TX, 5 * TX, 3 * TX], pos: [5 * TX, 8 * TX, 0], color: pal('cold.dim'), rot: [0, 0, -0.52] },
    { size: [12 * TX, 2 * TX, 9 * TX], pos: [TX, 3.5 * TX, TX], color: pal('husk.doubt.base') },
    { size: [2 * TX, 5 * TX, 3 * TX], pos: [6 * TX, 6 * TX, 0], color: pal('cold.dim'), rot: [0, 0, -0.52] },
    { size: [14 * TX, 2 * TX, 10 * TX], pos: [2 * TX, TX, TX], color: pal('cold.dim') },
    { size: [2 * TX, 5 * TX, 3 * TX], pos: [7 * TX, 4 * TX, 0], color: pal('cold.dim'), rot: [0, 0, -0.52] },
    { size: [2 * TX, 6 * TX, 3 * TX], pos: [3 * TX, 10 * TX, 0], color: pal('cold.rim'), rot: [0, 0, -0.37] },
    { size: [3 * TX, 7 * TX, 4 * TX], pos: [-6 * TX, 4 * TX, TX], color: pal('husk.doubt.hi'), rot: [0, 0, 0.45] },
  ],
});

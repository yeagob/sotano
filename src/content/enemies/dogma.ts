import { phrase, field } from '../../enemies/choreography';
import { pal } from '../palette';
import { barRest } from '../../combat/polarity';
import { emitter } from '../../enemies/behaviours';
import { defineEnemy, TX, type Enemy, type EnemyCtx } from '../../enemies/types';

const decree = (e: Enemy, ctx: EnemyCtx) => {
  const share = barRest(e.hp, e.maxHp);
  const effect = share > 0.5 ? 'mute' : share > 0.25 ? 'slow' : 'sting';
  ctx.strike(e, { lead: 0.6, live: 4, damage: 2, shape: { kind: 'field', x: e.body.x, y: e.body.y, z: e.body.z, r: 3, effect } });
};

export default defineEnemy({
  id: 'dogma',
  name: 'Dogma',
  pattern: 'It has always been this way.',
  hp: 120,
  speed: 0,
  size: [0.8, 2.6],
  contactDamage: 0,
  cost: 4,
  minFloor: 5,
  maxFloor: 6,
  armor: 0.2,
  drops: { heart: 0.1, key: 0.06 },
  behaviour: phrase('decree-side', emitter({ every: 5, shot: decree }), {
    reach: 5.4, tell: 1, recover: 2.6, move: 'stand', queued: true,
    action(e, ctx, { t }, lead) {
      const share = barRest(e.hp, e.maxHp), effect = share > 0.5 ? 'mute' : share > 0.25 ? 'slow' : 'sting';
      const b = e.body, d = Math.hypot(t.x - b.x, t.z - b.z) || 1;
      const x = b.x + (t.x - b.x) / d * 1.6, z = b.z + (t.z - b.z) / d * 1.6;
      if (ctx.safe(e, x, b.y + 0.02, z)) field(e, ctx, x, z, lead, 1.75, effect, 2.5, 2);
    }
  }),
  model: [
    { size: [15 * TX, 34 * TX, 10 * TX], pos: [0, 18 * TX, 0], color: pal('paper.dark'), name: 'body' },
    { size: [22 * TX, 4 * TX, 13 * TX], pos: [0, 2 * TX, 0], color: pal('paper.base') },
    { size: [24 * TX, 4 * TX, 12 * TX], pos: [0, 34 * TX, 0], color: pal('paper.dark') },
    { size: [26 * TX, 4 * TX, 14 * TX], pos: [0, 38 * TX, 0], color: pal('paper.base') },
    { size: [4 * TX, 28 * TX, 8 * TX], pos: [-8 * TX, 18 * TX, 2 * TX], color: pal('paper.base') },
    { size: [TX, 24 * TX, TX], pos: [-5 * TX, 20 * TX, 6 * TX], color: pal('ink.line') },
    { size: [4 * TX, 28 * TX, 8 * TX], pos: [8 * TX, 18 * TX, 2 * TX], color: pal('paper.base') },
    { size: [TX, 24 * TX, TX], pos: [5 * TX, 20 * TX, 6 * TX], color: pal('ink.line') },
    { size: [8 * TX, 2 * TX, 2 * TX], pos: [0, 9 * TX, 5.5 * TX], color: pal('paper.base') },
    { size: [8 * TX, 2 * TX, 2 * TX], pos: [0, 13 * TX, 5.5 * TX], color: pal('paper.base') },
    { size: [8 * TX, 2 * TX, 2 * TX], pos: [0, 17 * TX, 5.5 * TX], color: pal('paper.base') },
    { size: [8 * TX, 8 * TX, TX], pos: [0, 25 * TX, 5.5 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, TX], pos: [0, 25 * TX, 6.5 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
  ],
});

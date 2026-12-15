import { phrase, owned } from '../../enemies/choreography';
import { pal } from '../palette';
import { chase, wave } from '../../enemies/behaviours';
import { defineEnemy, TX, type Behaviour, type Enemy, type EnemyCtx } from '../../enemies/types';

const swim = chase({});

const surge: Behaviour = {
  name: 'surge',
  update(e: Enemy, ctx: EnemyCtx) {
    swim.update(e, ctx);
    e.clock += ctx.dt;
    if (e.clock >= 4) { e.clock = 0; wave(e, ctx, 2.4, 1.2, 0.8); }
  },
};

export default defineEnemy({
  id: 'undertow',
  name: 'Overload',
  pattern: 'It is too much',
  hp: 28,
  speed: 0.7,
  size: [0.5, 0.6],
  contactDamage: 4,
  cost: 2,
  minFloor: 3,
  maxFloor: 4,
  drops: { heart: 0.08 },
  elements: { water: { path: 'dwell', speed: 1.5 } },
  behaviour: phrase('undertow-corridor', surge, {
    reach: 7, tell: 1.15, recover: 1.8, move: 'anchor', queued: true,
    action(e, ctx, { t }, lead) {
      const b = e.body, x = t.x - b.x, z = t.z - b.z;
      const axis = Math.abs(x) > Math.abs(z) ? 'x' : 'z';
      const from = axis === 'x' ? b.x : b.z, side = Math.sign(axis === 'x' ? x : z) || 1;
      const cross = axis === 'x' ? b.z : b.x;
      let reach = 0;
      for (let j = 0.5; j <= 6; j += 0.5) {
        if (!ctx.safe(e, b.x + (axis === 'x' ? j * side : 0), b.y + 0.02, b.z + (axis === 'z' ? j * side : 0))) break;
        reach = j;
      }
      if (reach < 1) return;
      owned(e, ctx, { lead, live: reach / 4.6, damage: 8, screened: true, shape: { kind: 'sweep', axis, clip: true, across: [cross - 1.12, cross + 1.12],
        from, to: from + side * reach, speed: 4.6, y: b.y, height: 1.15, width: 0.55 } });
    }
  }),
  model: [
    { size: [16 * TX, 4 * TX, 8 * TX], pos: [0, 2 * TX, 0], color: pal('cold.deep'), name: 'body' },
    { size: [9 * TX, 5 * TX, 7 * TX], pos: [-4 * TX, 5 * TX, 0], color: pal('cold.dim') },
    { size: [9 * TX, 3 * TX, 6 * TX], pos: [-2 * TX, 8 * TX, 0], color: pal('cold.rim') },
    { size: [7 * TX, 2 * TX, 6 * TX], pos: [2 * TX, 9 * TX, 0], color: pal('cold.body') },
    { size: [3 * TX, 3 * TX, 6 * TX], pos: [5 * TX, 7 * TX, 0], color: pal('cold.rim') },
    { size: [7 * TX, 4 * TX, 0.5 * TX], pos: [-2 * TX, 4.5 * TX, 4.25 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-4 * TX, 4.5 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [0, 4.5 * TX, 4.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [4 * TX, 2 * TX, 6 * TX], pos: [7 * TX, 3 * TX, 0], color: pal('cold.dim') },
    { size: [9 * TX, TX, TX], pos: [-5 * TX, TX, 4.5 * TX], color: pal('cold.rim') },
  ],
});

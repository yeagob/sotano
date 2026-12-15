import { clearLine, phrase, lane } from '../../enemies/choreography';
import { pal } from '../palette';
import { flit } from './distraction';
import { defineEnemy, TX, type Behaviour, type Enemy } from '../../enemies/types';

const passes = new WeakMap<Enemy, { x: number; z: number; remaining: number }>();
const channel = phrase('one-buzz', flit, {
  reach: 7, tell: 0.48, recover: 1.8, move: 'cross', airtime: 1.6, tellShape: 'double', queued: true,
  action(e, ctx, { t }, lead) {
    ctx.cue(e, 'noise-buzz');
    ctx.fx(e.body.x, e.body.y + 0.8, e.body.z, pal('cold.white'), 12, 1.8, 0.07);
    lane(e, ctx, t, lead, 6, 2, 0.38, 0.2, 0.2); },
  afterTell(e, _ctx, { t }) {
    const dx = t.x - e.body.x, dz = t.z - e.body.z, d = Math.hypot(dx, dz);
    if (d > 0.05 && e.speed > 0) passes.set(e, { x: dx / d, z: dz / d, remaining: Math.min(1.2, (d + 0.6) / (e.speed * 3.2)) });
  },
});
const oneBuzz: Behaviour = {
  name: channel.name,
  update(e, ctx) {
    const run = passes.get(e);
    if (!run || e.faction !== 'projection') {
      if (run) passes.delete(e);
      channel.update(e, ctx);
      return;
    }
    run.remaining -= ctx.dt;
    const b = e.body, look = b.hw + 0.7;
    // Cover placed during the warning cancels the fixed path instead of redirecting it.
    if (run.remaining <= 0 || !clearLine(ctx, b, { x: b.x + run.x * look, y: b.y, z: b.z + run.z * look })) {
      passes.delete(e);
      channel.update(e, ctx);
      return;
    }
    e.hover = 1;
    e.wishX = run.x * 3.2; e.wishZ = run.z * 3.2; e.armed = true; e.pulse = 1;
  },
};

export default defineEnemy({
  id: 'noise',
  name: 'Noise',
  pattern: 'Ooh! And that! And that!',
  hp: 8,
  speed: 2.4,
  size: [0.2, 0.2],
  contactDamage: 2,
  cost: 3,
  minFloor: 4,
  maxFloor: 9,
  drops: { heart: 0.03 },
  behaviour: oneBuzz,
  model: [
    { size: [6 * TX, 4 * TX, 5 * TX], pos: [0, 2 * TX, 0], color: pal('husk.doubt.hi') },
    { size: [6 * TX, 4 * TX, 0.5 * TX], pos: [0, 2 * TX, 2.75 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-1.5 * TX, 2 * TX, 3.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [1.5 * TX, 2 * TX, 3.25 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [TX, 3 * TX, 3 * TX], pos: [-4 * TX, 2 * TX, 0], color: pal('cold.dim') },
    { size: [TX, 5 * TX, 3 * TX], pos: [-5 * TX, TX, 0], color: pal('cold.rim') },
    { size: [TX, 2 * TX, 3 * TX], pos: [-6 * TX, 3 * TX, 0], color: pal('cold.dim') },
    { size: [TX, 3 * TX, 3 * TX], pos: [4 * TX, 2 * TX, 0], color: pal('cold.dim') },
    { size: [TX, 5 * TX, 3 * TX], pos: [5 * TX, 3 * TX, 0], color: pal('cold.rim') },
    { size: [TX, 2 * TX, 3 * TX], pos: [6 * TX, TX, 0], color: pal('cold.dim') },
  ],
});

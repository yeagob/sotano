import { relayAlarm } from '../../enemies/commitment';
import { alarmLight } from './alarm-light';
import { defineEnemy, type Behaviour, type Enemy, type EnemyCtx } from '../../enemies/types';

const RADIUS = 2.2, LINK = 4, FUSE = 0.9, RUSH = 1.6, TRIGGER = 2.2;
const KIN = ['alarm', 'panic'];

const alarm: Behaviour = {
  name: 'alarm',
  update(e: Enemy, ctx: EnemyCtx) {
    if (e.state === 'swell') {
      e.wishX = 0; e.wishZ = 0;
      e.timer -= ctx.dt;
      e.pulse = Math.min(1, Math.ceil((1 - e.timer / FUSE) * 3) / 3);
      for (const k of ctx.others(e, LINK, KIN)) if (k.state !== 'swell') { k.state = 'swell'; k.timer = 0.4; }
      if (e.timer <= 0) { ctx.burst(e, RADIUS); ctx.kill(e); }
      return;
    }
    const t = ctx.target(e);
    e.timer += ctx.dt;
    e.pulse = 0.15 + 0.15 * Math.sin(e.timer * 11);
    if (!t) { e.wishX = 0; e.wishZ = 0; return; }
    const [dx, dz] = ctx.toward(e, t);
    e.wishX = dx * RUSH; e.wishZ = dz * RUSH;
    if (ctx.dist(e, t) < TRIGGER) { e.state = 'swell'; e.timer = FUSE; }
  },
};

export default defineEnemy({
  id: 'alarm',
  name: 'Alarm',
  pattern: 'Everyone, something is wrong!',
  hp: 28,
  speed: 2.4,
  size: [0.38, 0.9],
  contactDamage: 0,
  cost: 2,
  minFloor: 3,
  maxFloor: 6,
  drops: { bomb: 0.25, heart: 0.05 },
  elements: {
    water: { speed: 0.5, path: 'cross', enter: e => { e.state = 'calm'; e.timer = 2.5; e.pulse = 0; } },
    fire: { path: 'avoid', enter: e => { if (e.state !== 'swell') { e.state = 'swell'; e.timer = 0.3; } } },
    lava: { path: 'avoid', enter: e => { if (e.state !== 'swell') { e.state = 'swell'; e.timer = 0.3; } } },
  },
  behaviour: relayAlarm(alarm),
  model: alarmLight,
  surface: '01L',
});

import { clearLine } from '../../enemies/choreography';
import { pal } from '../palette';
import { defineEnemy, TX, type Behaviour, type Enemy, type EnemyCtx } from '../../enemies/types';

// Avoidance's cycle (docs/design/built/projections/AVOIDANCE.md). Shut: out of sight, not hittable. When you come
// within reach it announces itself: a few pale motes gather for OMEN seconds while it stays hidden, then it breaks out
// with a small hop and steps sideways, so the shot comes only after it has moved (AIM: 0.85 s after it appears, never
// at once). Out, it stays visible for a window drawn on the enemy stream: between one cycle and WINDOW_MAX cycles. Each
// cycle of the window is a hop and a step, the aim, the shot, and a peek; the window's last peek takes the time left,
// then it shuts.

/** Reach: within this many blocks of you it starts its cycle. */
const REACH = 7;
/** Seconds shut (out of sight, not hittable). */
const SHUT = 3;
/** Seconds of the omen: hidden, a few motes gather and a sound rises. */
const OMEN = 1;
/** Seconds of the emergence: a hop up and a step sideways, visible and hittable. */
const EMERGE = 0.55;
/** Seconds it stands after the emergence, flaring its eyes, before it shoots. */
const AIM = 0.3;
const aimMarks = new WeakMap<Enemy, {x: number; y: number; z: number}>();
/** Seconds it stays visible after its shot, then it shuts (or it goes on to its next cycle in the window). */
const PEEK = 1.2;
/** One cycle while out: the hop and step, the aim and the shot, and the peek after it. The shortest window. */
const CYCLE = EMERGE + AIM + PEEK;
/** A window lasts between one cycle and this many cycles, drawn when it breaks out (about 2.05 to 10.25 seconds). */
const WINDOW_MAX = 5;
/** Seconds between two omen motes; each mote is two at most, on a ring round the spot. */
const MOTE_STEP = 0.14;
/** Upward speed of the hop (blocks a second): a hop of about half a block. */
const HOP = 5.5;
/** How far it steps sideways when it breaks out (blocks). */
const STEP = 1.2;
/** The motes' ring round the spot (blocks). */
const RING = 1.2;
/** The golden angle: successive motes spread round the ring without repeating a place. */
const GOLDEN = 2.39996;
/** The walk speed, used only for the step out (it never walks on its own). */
const WALK = 2.5;

/** The direction of its last step out (never saved on the enemy: a drawing and a walk only). */
const steps = new WeakMap<Enemy, [number, number]>();
/** Seconds of the visible window still to spend, from its breakout to its shut (never saved on the enemy). */
const windows = new WeakMap<Enemy, number>();
/** The peek that is followed by another cycle of the same window; any other peek closes it. */
const again = new WeakSet<Enemy>();

const shut: Behaviour = {
  name: 'shut',
  update(e: Enemy, ctx: EnemyCtx) {
    e.wishX = 0; e.wishZ = 0;
    e.timer -= ctx.dt;
    const left = windows.get(e);
    if (left !== undefined) windows.set(e, left - ctx.dt);
    switch (e.state) {
      case 'omen': return omen(e, ctx);
      case 'emerge': return emerge(e, ctx);
      case 'aim': return aim(e, ctx);
      case 'peek': return peek(e, ctx);
      default: return shutting(e, ctx);
    }
  },
};

/** Shut (or just spawned): when its shut time is up and you are near, its omen begins; otherwise it waits on. */
function shutting(e: Enemy, ctx: EnemyCtx) {
  e.pulse = 0;
  if (e.timer > 0) return;
  const t = ctx.target(e);
  if (t && ctx.dist(e, t) < REACH) {
    e.state = 'omen'; e.timer = OMEN; e.tags.add('shut');
    ctx.hide(e, true);
    ctx.cue(e, 'omen');
    return;
  }
  e.timer = 0.5;
}

/** The omen: still hidden and unhittable, a few pale motes gather round the spot as it nears breaking out. */
function omen(e: Enemy, ctx: EnemyCtx) {
  e.pulse = 0;
  const used = OMEN - e.timer;
  const before = Math.floor((used - ctx.dt) / MOTE_STEP), now = Math.floor(used / MOTE_STEP);
  if (now !== before && e.timer > 0) {
    // two motes per step, pale ramp (DECISIONS §7.3: an omen never reads as a hit)
    for (let k = 0; k < 2; k++) {
      const a = (now * 2 + k) * GOLDEN;
      ctx.fx(e.body.x + Math.cos(a) * RING, e.body.y + 0.3, e.body.z + Math.sin(a) * RING, pal('cold.body'), 1, 0.5, 0.06);
    }
  }
  if (e.timer > 0) return;
  // it breaks out for a window of its own, drawn now on the enemy stream, and is visible from now on
  windows.set(e, CYCLE * (1 + (WINDOW_MAX - 1) * ctx.draw()));
  ctx.hide(e, false);
  breakOut(e, ctx);
}

/** A hop up and a step sideways, visible: the start of every cycle of the window, the first one included. */
function breakOut(e: Enemy, ctx: EnemyCtx) {
  steps.set(e, stepDir(e, ctx));
  e.state = 'emerge'; e.timer = EMERGE; e.tags.delete('shut');
  ctx.cue(e, 'leap');
  ctx.fx(e.body.x, e.body.y + 0.6, e.body.z, pal('cold.white'), 6, 1.5, 0.07);
  e.body.vy = HOP;
}

/** It is out: it hops and steps sideways. Hittable from the first frame. It never shoots during this. */
function emerge(e: Enemy, ctx: EnemyCtx) {
  e.pulse = 0.2;
  const [dx, dz] = steps.get(e) ?? [0, 0];
  e.wishX = dx * WALK; e.wishZ = dz * WALK;
  if (e.timer > 0) return;
  e.wishX = 0; e.wishZ = 0;
  e.state = 'aim'; e.timer = AIM;
  const t = ctx.target(e);
  if (t && e.faction === 'projection') aimMarks.set(e, { x: t.x, y: t.y, z: t.z });
}

/** It stands and flares its eyes: the read before the shot. */
function aim(e: Enemy, ctx: EnemyCtx) {
  e.wishX = 0; e.wishZ = 0;
  e.pulse = Math.min(1, 1 - e.timer / AIM);
  if (e.timer > 0) return;
  const live = ctx.target(e);
  const t = e.faction === 'projection' ? aimMarks.get(e) : live;
  aimMarks.delete(e);
  if (live && t && clearLine(ctx, e.body, t)) ctx.shootAt(e, t.x, t.y + 1, t.z);
  // the peek after this shot is a full one when another cycle still fits after it; otherwise it takes the time left
  const left = windows.get(e) ?? PEEK;
  const more = left - PEEK >= EMERGE + AIM;
  if (more) again.add(e); else again.delete(e);
  e.state = 'peek'; e.timer = more ? PEEK : left;
}

/** It has shot: it stays out, then it goes on to its next cycle of the window or shuts. */
function peek(e: Enemy, ctx: EnemyCtx) {
  e.pulse = 0.5;
  if (e.timer > 0) return;
  if (again.has(e)) return breakOut(e, ctx);
  e.state = 'shut'; e.timer = SHUT; e.tags.add('shut'); e.pulse = 0;
  windows.delete(e);
  ctx.hide(e, true);
}

/**
 * Where it steps out: sideways from the line from you through it. The side alternates with the last step of the
 * window, so its cycles zig-zag across the line; the first step's side is picked by its id. Falls back to the other
 * side, then to standing still (a hop only) when neither is safe.
 */
function stepDir(e: Enemy, ctx: EnemyCtx): [number, number] {
  const t = ctx.target(e);
  if (!t) return [0, 0];
  const vx = e.body.x - t.x, vz = e.body.z - t.z, l = Math.hypot(vx, vz) || 1;
  const px = -vz / l, pz = vx / l;
  const last = steps.get(e);
  const side = last ? (last[0] * px + last[1] * pz > 0 ? -1 : 1) : (e.id % 2 ? 1 : -1);
  for (const s of [side, -side]) {
    const x = e.body.x + px * s * STEP, z = e.body.z + pz * s * STEP;
    if (ctx.safe(e, x, e.body.y, z)) return [px * s, pz * s];
  }
  return [0, 0];
}

export default defineEnemy({
  id: 'avoidance',
  name: 'Avoidance',
  pattern: 'Looking away from what hurts',
  hp: 20,
  speed: WALK,
  size: [0.42, 0.42],
  contactDamage: 0,
  cost: 2,
  minFloor: 1,
  maxFloor: 2,
  drops: { heart: 0.07, key: 0.04 },
  behaviour: shut,
  model: [
    { size: [12 * TX, 5 * TX, 6 * TX], pos: [0, 3 * TX, 0], color: pal('husk.doubt.dark'), name: 'body' },
    { size: [14 * TX, 2 * TX, 9 * TX], pos: [0, TX, TX], color: pal('cold.dim') },
    { size: [7 * TX, 4 * TX, 0.5 * TX], pos: [-TX, 3.75 * TX, 3.25 * TX], color: pal('ink.void') },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [-3 * TX, 3.75 * TX, 3.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [2 * TX, 2 * TX, 0.5 * TX], pos: [TX, 3.75 * TX, 3.75 * TX], color: pal('cold.white'), glow: true, name: 'tell' },
    { size: [14 * TX, 3 * TX, 9 * TX], pos: [-0.5 * TX, 7 * TX, TX], color: pal('husk.doubt.hi'), rot: [0, 0, -0.15] },
    { size: [9 * TX, TX, 6 * TX], pos: [-TX, 9 * TX, 0], color: pal('cold.rim'), rot: [0, 0, -0.15] },
    { size: [2 * TX, 4 * TX, 6 * TX], pos: [6 * TX, 3.5 * TX, TX], color: pal('husk.doubt.hi') },
  ],
});

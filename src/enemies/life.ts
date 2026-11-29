// How a flock of friendly creatures lives in its habitat (docs/design/built/creatures/HABITATS.md): a circle, a circle
// round one of them, a swarm that drifts together, two together, two at play (one runs round the other), or a single
// file from stop to stop. The flock's own clock, stop and roam spot are advanced by
// `tickFlock` (once a frame, by the habitat manager), so a hidden or missing member changes nothing; each member's
// behaviour only reads them.

import type { Character, Social } from '../content/creatures/habitats';
import { hash3 } from '../core/rng';
import type { Behaviour, Enemy, EnemyCtx } from './types';

export interface Flock {
  readonly social: Social;
  readonly def: string;
  readonly ch: Character;
  /** Its seed: every choice the flock makes is `hash3` of it (never cosmetic randomness). */
  readonly seed: number;
  /** The circle's centre and radius, or the place a pair roams round. */
  readonly cx: number; readonly cz: number; readonly r: number;
  /** The floor it stands on (world y of the standing cell). */
  readonly y: number;
  /** A file's stops, or a pair's spots: standable cells the planner checked. */
  readonly stops: readonly (readonly [number, number])[];
  /** The members in order (null while one is not spawned). */
  members: (Enemy | null)[];
  /** Seconds since the flock began. */
  t: number;
  /** The stop (or spot) its leader walks to, and seconds left resting there (≤ 0: walking). */
  leg: number;
  rest: number;
  /** Seconds the leader has walked toward the current stop without arriving. */
  stuck: number;
  /** A swarm's heart: the point it drifts round, moving from stop to stop on its own. */
  ax: number; az: number;
  /** A circle the player stepped into: its members scatter out and watch until the player leaves, then gather again. */
  scattered?: boolean;
}

/** Within this many blocks a member is at its place. */
const ARRIVE = 0.45;
/** A leader that has not reached its stop after this many seconds gives up on it. */
const STUCK_AFTER = 7;
/** The gap a follower keeps behind the one it follows. */
const FILE_GAP = 1.15;
/** How far the one at play runs round its partner, and how fast (radians a second). */
const TAG_R = 1.7, TAG_SPIN = 2.1;
/** A swarm's heart moves at this share of the kind's pace, so its members keep up. */
const SWARM_PACE = 0.7;
/** A circle breaks when the player stands this far inside its ring (or nearer its centre), gathers again once the
 *  player is SCATTER_LEAVE past the ring, and its members wait SCATTER_OUT past the ring. */
const SCATTER_IN = 0.6, SCATTER_LEAVE = 2.5, SCATTER_OUT = 3.5;
/** A broken circle's members hurry out at this many times their kind's speed, the slowest too. */
const SCATTER_HURRY = 2.4;

/** Whether the player breaks circle `f` now: inside its ring and on its level, kept until the player is well clear. */
export function scatterOf(f: Flock, you: { x: number; y: number; z: number } | null): boolean {
  if (f.social !== 'circle' && f.social !== 'centre') return false;
  if (!you || Math.abs(you.y - f.y) > 2.5) return (f.scattered = false);
  const d = Math.hypot(you.x - f.cx, you.z - f.cz);
  f.scattered = f.scattered ? d < f.r + SCATTER_LEAVE : d < Math.max(0.8, f.r - SCATTER_IN);
  return f.scattered;
}

/** The leader of a file or a pair: its first member that is out and about. */
export function leaderOf(f: Flock): Enemy | null {
  for (const m of f.members) if (m && m.alive && !m.hidden) return m;
  return null;
}

/** The stop the flock goes to after `leg`: a file walks its stops in turn, a pair picks among its spots. */
export function nextLeg(f: Flock, leg: number, n: number): number {
  if (f.social === 'route' || f.stops.length < 2) return (leg + 1) % Math.max(1, f.stops.length);
  const step = 1 + Math.floor(hash3(f.seed, n, 3, 0x11fe) * (f.stops.length - 1));
  return (leg + step) % f.stops.length;
}

/** Seconds of rest at a stop, between the character's least and most. */
function restOf(f: Flock, n: number): number {
  const [a, b] = f.ch.pause;
  return a + hash3(f.seed, n, 5, 0x2e57) * (b - a);
}

/** One frame of the flock's own life: its clock, and its leader's way from stop to stop. */
export function tickFlock(f: Flock, dt: number): void {
  f.t += dt;
  if (f.social === 'circle' || f.social === 'centre' || f.stops.length < 2) return;
  if (f.rest > 0) {
    f.rest -= dt;
    if (f.rest <= 0) { f.leg = nextLeg(f, f.leg, Math.floor(f.t * 10)); f.stuck = 0; }
    return;
  }
  const [sx, sz] = f.stops[f.leg];
  let at: { x: number; z: number };
  if (f.social === 'swarm') {
    // the swarm's heart is no member: it drifts on its own, and the swarm follows it
    const dx = sx + 0.5 - f.ax, dz = sz + 0.5 - f.az, d = Math.hypot(dx, dz), step = Math.min(d, SWARM_PACE * f.ch.pace * dt);
    if (d > 0.01) { f.ax += (dx / d) * step; f.az += (dz / d) * step; }
    at = { x: f.ax, z: f.az };
  } else {
    const lead = leaderOf(f);
    if (!lead) return;
    at = lead.body;
  }
  f.stuck += dt;
  if (Math.hypot(sx + 0.5 - at.x, sz + 0.5 - at.z) < ARRIVE * 2 || f.stuck > STUCK_AFTER) {
    f.rest = restOf(f, f.leg + Math.floor(f.t));
    f.stuck = 0;
  }
}

/** A circle is never tighter than this: under it, it reads as a heap and not a ring. */
export const CIRCLE_MIN = 1.4;

/** The radius of a circle of `n` members at the kind's spacing (never under CIRCLE_MIN). */
export function circleRadius(n: number, spacing: number): number {
  return Math.max(CIRCLE_MIN, (n * spacing) / (Math.PI * 2));
}

/** Which way a circle turns: each flock its own. */
const spinOf = (f: Flock) => (hash3(f.seed, 0, 2, 0x5108) < 0.5 ? -1 : 1) * f.ch.spin;

/** Where member `k` of a circle of `n` stands now (a circle round one of them leaves that one out of the ring). */
export function circleSlot(f: Flock, k: number, n = f.members.length): [number, number] {
  n = Math.max(1, n);
  const ch = f.ch;
  const a = hash3(f.seed, 0, 1, 0x5107) * Math.PI * 2 + (k * Math.PI * 2) / n + spinOf(f) * f.t;
  const r = f.r * (1 + ch.breathe * Math.sin(f.t * 0.6)) + ch.sway * Math.sin(f.t * 0.9 + k * 1.7);
  return [f.cx + Math.cos(a) * r, f.cz + Math.sin(a) * r];
}

/** Where member `k` wants to be this frame, or null when it holds where it is. */
export function placeOf(f: Flock, k: number): [number, number] | null {
  if (f.social === 'circle') return circleSlot(f, k);
  if (f.social === 'centre') return k === 0 ? [f.cx, f.cz] : circleSlot(f, k - 1, f.members.length - 1);
  if (f.social === 'swarm') {
    // each member keeps its own orbit round the swarm's heart: near or far, slow or quick, one way or the other
    const r = 0.5 + hash3(f.seed, k, 7, 0x5a1) * f.r, w = (0.25 + hash3(f.seed, k, 8, 0x5a2) * 0.7) * (hash3(f.seed, k, 9, 0x5a3) < 0.5 ? -1 : 1);
    const a = hash3(f.seed, k, 10, 0x5a4) * Math.PI * 2 + w * f.t, wob = f.ch.sway * Math.sin(f.t * 1.3 + k);
    return [f.ax + Math.cos(a) * (r + wob), f.az + Math.sin(a) * (r + wob)];
  }
  if (f.stops.length === 0) return null;
  const lead = leaderOf(f);
  const me = f.members[k];
  if (!lead || lead === me) {
    if (f.rest > 0) return null;
    const [sx, sz] = f.stops[f.leg];
    return [sx + 0.5, sz + 0.5];
  }
  // a follower walks behind the one before it in the file (a pair's partner beside its leader)
  let ahead: Enemy | null = null;
  for (let j = k - 1; j >= 0; j--) { const m = f.members[j]; if (m && m.alive && !m.hidden) { ahead = m; break; } }
  if (!ahead) ahead = lead;
  if (f.social === 'tag') {
    // play: it runs round its partner, who keeps roaming
    const a = hash3(f.seed, k, 11, 0x7a9) * Math.PI * 2 + TAG_SPIN * f.ch.pace * f.t * (k % 2 ? 1 : -1);
    return [lead.body.x + Math.cos(a) * TAG_R, lead.body.z + Math.sin(a) * TAG_R];
  }
  const h = ahead.face ?? 0, side = f.social === 'pair' ? 0.75 : 0;
  return [ahead.body.x - Math.sin(h) * FILE_GAP + Math.cos(h) * side, ahead.body.z - Math.cos(h) * FILE_GAP - Math.sin(h) * side];
}

/** Turns `e` toward heading `to` (radians, the model's y rotation) by at most `rate` × dt. */
function turn(e: Enemy, to: number, rate: number, dt: number) {
  const from = e.face ?? to;
  const d = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  e.face = from + Math.max(-rate * dt, Math.min(rate * dt, d));
}

/** Lifts a flyer to its hover height with a slow bob; a walker stays on the ground. */
function hoverAt(e: Enemy, height: number) {
  if (height <= 0) return;
  e.hover = height + Math.sin(e.clock * 2.4 + e.id) * 0.2;
}

/**
 * The behaviour of member `k` of `flock`. It walks to its place (an arrival slows it), keeps its shy distance from
 * the player, and at rest faces in (a circle), turns to watch the player (a curious kind), hops (play) or sings.
 */
export function life(flock: Flock, k: number): Behaviour {
  return {
    name: `life:${flock.social}`,
    update(e: Enemy, ctx: EnemyCtx) {
      const ch = flock.ch, dt = ctx.dt, b = e.body;
      e.clock += dt;
      hoverAt(e, ch.hover);
      const you = ctx.near(e);
      const broken = scatterOf(flock, you);
      let place = placeOf(flock, k);
      if (broken) {
        // the ring breaks: each runs out along its own way from the centre and waits there, watching
        // (the one at the centre of a circle round one has no way out of its own: it takes a seeded one)
        let dx = b.x - flock.cx, dz = b.z - flock.cz;
        if (Math.hypot(dx, dz) < 0.3) { const a = hash3(flock.seed, k, 12, 0x5c4) * Math.PI * 2; dx = Math.cos(a); dz = Math.sin(a); }
        const d = Math.hypot(dx, dz), out = flock.r + SCATTER_OUT;
        place = [flock.cx + (dx / d) * out, flock.cz + (dz / d) * out];
      }
      let wx = 0, wz = 0, moving = false;
      if (place) {
        const dx = place[0] - b.x, dz = place[1] - b.z, d = Math.hypot(dx, dz);
        if (d > ARRIVE) {
          const s = Math.min(1, d / 1.5) * (broken ? SCATTER_HURRY : ch.pace);
          wx = (dx / d) * s; wz = (dz / d) * s; moving = d > ARRIVE * 2;
        }
      }
      if (you && ch.shy > 0) {
        const dx = b.x - you.x, dz = b.z - you.z, d = Math.hypot(dx, dz);
        if (d < ch.shy && d > 0.01) { const push = (ch.shy - d) / ch.shy * 1.4; wx += (dx / d) * push; wz += (dz / d) * push; moving = true; }
      }
      const l = Math.hypot(wx, wz);
      const cap = broken ? SCATTER_HURRY : 1.4;
      if (l > cap) { wx *= cap / l; wz *= cap / l; }
      e.wishX = wx; e.wishZ = wz;
      if (moving && l > 0.15) turn(e, Math.atan2(wx, wz), 6, dt);
      else if (you && (broken || (ch.curious > 0 && Math.hypot(you.x - b.x, you.z - b.z) < ch.curious))) turn(e, Math.atan2(you.x - b.x, you.z - b.z), 3, dt);
      else if (flock.social === 'centre' && k === 0) turn(e, (e.face ?? 0) + 1, 0.35, dt);
      else if (flock.social === 'circle' || flock.social === 'centre') turn(e, Math.atan2(flock.cx - b.x, flock.cz - b.z), 2, dt);
      // play: a little hop now and then while it rests
      if (ch.hop > 0 && !moving && b.onGround && ch.hover <= 0 && hash3(flock.seed, k, Math.floor(e.clock / ch.hop), 0x4095) < dt * 2 / ch.hop * ch.hop) b.vy = 4.2;
      e.pulse = ch.hover > 0 ? 0.5 + 0.5 * Math.sin(e.clock * 3 + k) : 0;
      if (ch.song > 0) {
        e.timer -= dt;
        if (e.timer <= 0) {
          e.timer = ch.song * (0.7 + 0.6 * hash3(flock.seed, k, Math.floor(e.clock), 0x50ff));
          if (ctx.quiet(e)) ctx.cue(e, 'chirp');
        }
      }
    },
  };
}

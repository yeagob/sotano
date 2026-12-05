// The feel of Irimi's dash beyond its trail (issue #306, DASH.md §4): the speed streaks of a forward dash,
// the aura round the body in every direction, and the camera's push. Pure geometry and curves: the game
// draws what these return, so the rules are testable without a renderer. Randomness comes in as `rnd`
// (the game passes `fx.random`, cosmetic only: docs/architecture/RNG.md).

import type { DashDir } from '../input/gestures';
import { DASH_REACH, DASH_TIME } from '../entities/dash';

// ---- The camera's push ---------------------------------------------------------------------------

/** Degrees the field of view widens at the peak of a forward dash. */
export const DASH_FOV_FORWARD = 8;
/** Degrees it widens at the peak of a dash back, left or right: the eye does not run into the view, so less. */
export const DASH_FOV_SIDE = 4;
/** Seconds the view takes to settle back after the dash ends (an ease, never a snap). */
export const DASH_FOV_RELAX = 0.16;

/**
 * Degrees added to the field of view `age` seconds after a dash started. It rises through the dash (ease-out,
 * peak as the dash ends) and settles over DASH_FOV_RELAX after it (ease-in-out), so the push is felt but
 * ends 0.34 s after the start. Zero with reduced motion: the view never moves on its own then.
 */
export function dashFovKick(age: number, dir: DashDir | null, reducedMotion: boolean): number {
  if (reducedMotion || dir === null || !(age >= 0) || age >= DASH_TIME + DASH_FOV_RELAX) return 0;
  const peak = dir === 'forward' ? DASH_FOV_FORWARD : DASH_FOV_SIDE;
  if (age <= DASH_TIME) return peak * Math.sin((Math.PI / 2) * (age / DASH_TIME));
  const k = (age - DASH_TIME) / DASH_FOV_RELAX;
  return peak * 0.5 * (1 + Math.cos(Math.PI * k));
}

// ---- The speed streaks (forward only) ------------------------------------------------------------

/** Streaks born each frame of a forward dash (one with reduced motion). */
export const STREAK_PER_FRAME = 3;
export const STREAK_PER_FRAME_REDUCED = 1;
/** Where a streak is born: this far ahead of the eye, along the dash, in blocks. */
export const STREAK_AHEAD = [2, 5] as const;
/** And this far off the line of the dash: never closer, so the middle of the view (the reticle) stays clear
 * (at least 9 degrees off it, outside the 8 degrees of DECISIONS §7.3). */
export const STREAK_OFF_AXIS = [0.8, 1.6] as const;
/** Length and thickness of a streak, in blocks: a thin line of air, like the wind's (DECISIONS §14.12). */
export const STREAK_LENGTH = [0.7, 1.1] as const;
export const STREAK_THICK = 0.025;
/** A streak drifts back along the dash at this speed (blocks/s) and lives this long (s: the ledger's floor, §7.3). */
export const STREAK_DRIFT = 6;
export const STREAK_LIFE = 0.3;

/** Only a forward dash draws streaks: the view runs into the air ahead of it. */
export function dashStreaks(dir: DashDir | null): boolean { return dir === 'forward'; }

export interface Vec3 { x: number; y: number; z: number }
export interface Streak { x: number; y: number; z: number; vx: number; vy: number; vz: number; len: number; dir: Vec3 }

/**
 * The streaks to lay this frame for a dash running along `v` (any length), seen from `eye`. Each is born in a
 * hollow cylinder ahead of the eye round the line of the dash, lies along it and drifts back, so the body runs
 * past it. Nothing for a dash that is not forward, or that a wall has stopped.
 */
export function streakSpawns(dir: DashDir | null, eye: Vec3, v: Vec3, rnd: () => number, reducedMotion = false): Streak[] {
  const l = Math.hypot(v.x, v.y, v.z);
  if (!dashStreaks(dir) || l < 1e-6) return [];
  const d = { x: v.x / l, y: v.y / l, z: v.z / l };
  // two directions across the dash: u is level, w completes the frame
  let ux = -d.z, uz = d.x;
  const ul = Math.hypot(ux, uz);
  if (ul < 1e-6) { ux = 1; uz = 0; } else { ux /= ul; uz /= ul; }
  const w = { x: d.y * uz, y: d.z * ux - d.x * uz, z: -d.y * ux };
  const n = reducedMotion ? STREAK_PER_FRAME_REDUCED : STREAK_PER_FRAME;
  const out: Streak[] = [];
  for (let i = 0; i < n; i++) {
    const a = ((i + rnd()) / n) * Math.PI * 2;
    const r = STREAK_OFF_AXIS[0] + (STREAK_OFF_AXIS[1] - STREAK_OFF_AXIS[0]) * rnd();
    const ahead = STREAK_AHEAD[0] + (STREAK_AHEAD[1] - STREAK_AHEAD[0]) * rnd();
    const c = Math.cos(a) * r, s = Math.sin(a) * r;
    out.push({
      x: eye.x + d.x * ahead + ux * c + w.x * s,
      y: eye.y + d.y * ahead + w.y * s,
      z: eye.z + d.z * ahead + uz * c + w.z * s,
      vx: -d.x * STREAK_DRIFT, vy: -d.y * STREAK_DRIFT, vz: -d.z * STREAK_DRIFT,
      len: STREAK_LENGTH[0] + (STREAK_LENGTH[1] - STREAK_LENGTH[0]) * rnd(),
      dir: d,
    });
  }
  return out;
}

// ---- The aura (every direction) ------------------------------------------------------------------

/** A typical projection's half width (most bodies are 0.3 to 0.5 blocks). */
const TYPICAL_HALF_WIDTH = 0.4;
/**
 * The aura's radius from the middle of the body: the body's half width, the dash's reach and a typical
 * projection's half width. A projection whose middle is inside the ring is touched, so the ring shows what
 * the dash hurts (0.95 blocks).
 */
export const AURA_RADIUS = 0.3 + DASH_REACH + TYPICAL_HALF_WIDTH;
/** Motes laid round the ring each frame of the dash, evenly spaced so every side gets its share. */
export const AURA_MOTES = 10;
/** Motes rise from this to this fraction of the body's height: always under the eye (0.9), never in its face. */
export const AURA_LOW = 0.1;
export const AURA_HIGH = 0.8;
/** They spread out from the body at this speed (blocks/s): force going out, not light gathering in. */
export const AURA_PUSH = 1.4;
export const AURA_LIFE = 0.3;
export const AURA_SIZE = 0.07;

export interface AuraMote { x: number; y: number; z: number; vx: number; vy: number; vz: number; angle: number }

/**
 * One frame of the aura: AURA_MOTES motes on a level ring of AURA_RADIUS round the body, one in each equal
 * slice of the circle (the slices turn by a random phase each frame), at heights under the eye, each pushed
 * outwards. The motes stay where they are born, so a dash leaves its ring behind and to its sides as it runs.
 */
export function auraMotes(body: { x: number; y: number; z: number; h: number }, rnd: () => number): AuraMote[] {
  const out: AuraMote[] = [];
  const phase = rnd();
  for (let i = 0; i < AURA_MOTES; i++) {
    const angle = ((i + phase) / AURA_MOTES) * Math.PI * 2;
    const c = Math.cos(angle), s = Math.sin(angle);
    const y = body.y + body.h * (AURA_LOW + (AURA_HIGH - AURA_LOW) * rnd());
    out.push({ x: body.x + c * AURA_RADIUS, y, z: body.z + s * AURA_RADIUS, vx: c * AURA_PUSH, vy: 0.3, vz: s * AURA_PUSH, angle });
  }
  return out;
}

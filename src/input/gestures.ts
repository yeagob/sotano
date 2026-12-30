// The gestures that dash (Irimi): a double tap of a movement key, a double flick of the left stick and a
// swipe on the left side of the phone. Pure and DOM-free, so the tests drive them with plain numbers
// (docs/design/built/practices/DASH.md §3). Directions are relative to the camera.

import { TAP_SLOP } from './bindings';

export type DashDir = 'forward' | 'back' | 'left' | 'right';

/** Two presses of the same direction this close (seconds) are a double tap. */
export const DOUBLE_TAP_S = 0.25;
/** The stick counts as pushed past this magnitude, and as returned under the lower one. */
export const FLICK_PUSH = 0.8;
export const FLICK_RETURN = 0.3;
/** A swipe must cover this many pixels within this many seconds. */
export const SWIPE_PX = 60;
export const SWIPE_S = 0.25;

export interface TouchDashHold { id: number; dir: DashDir; stick: boolean }

export function dashDirectionHeld(dir: DashDir, x: number, y: number, touch?: TouchDashHold | null): boolean {
  if (Math.hypot(x, y) < FLICK_RETURN) return !!touch && !touch.stick && touch.dir === dir;
  const along = dir === 'forward' ? y : dir === 'back' ? -y : dir === 'right' ? x : -x;
  const across = dir === 'forward' || dir === 'back' ? x : y;
  return along >= FLICK_RETURN && along + 1e-6 >= Math.abs(across) && (!touch || touch.dir === dir);
}

/** The direction a stick vector points to, by its dominant axis. A pad's y is negative when pushed up. */
export function stickDir(x: number, y: number): DashDir {
  if (Math.abs(x) >= Math.abs(y)) return x > 0 ? 'right' : 'left';
  return y < 0 ? 'forward' : 'back';
}

/** Two presses of one direction within DOUBLE_TAP_S. A third press starts a new pair. */
export class DoubleTap {
  private last = new Map<DashDir, number>();

  /** `now` in seconds. Returns the direction when this press completes a double tap. */
  press(dir: DashDir, now: number): DashDir | null {
    const prev = this.last.get(dir);
    if (prev !== undefined && now - prev <= DOUBLE_TAP_S) {
      this.last.delete(dir);
      return dir;
    }
    this.last.set(dir, now);
    return null;
  }
}

/**
 * Push the stick past FLICK_PUSH, return it under FLICK_RETURN, push it past FLICK_PUSH the same way within
 * DOUBLE_TAP_S of the first push. A push that does not return to neutral does not count (the stick must
 * come back before the second flick), and a held push never counts twice.
 */
export class DoubleFlick {
  private armed = true;
  private phase: 'idle' | 'first' | 'back' = 'idle';
  private dir: DashDir | null = null;
  private t0 = 0;

  /** `now` in seconds, `x` and `y` the raw left stick. Returns the direction on the second flick. */
  update(x: number, y: number, now: number): DashDir | null {
    const m = Math.hypot(x, y);
    if (this.phase !== 'idle' && now - this.t0 > DOUBLE_TAP_S) this.reset();
    if (m < FLICK_RETURN) {
      this.armed = true;
      if (this.phase === 'first') this.phase = 'back';
      return null;
    }
    if (m > FLICK_PUSH && this.armed) {
      this.armed = false;
      const d = stickDir(x, y);
      if (this.phase === 'back' && d === this.dir) {
        this.reset();
        return d;
      }
      this.phase = 'first';
      this.dir = d;
      this.t0 = now;
    }
    return null;
  }

  private reset() { this.phase = 'idle'; this.dir = null; }
}

/** The direction of a swipe that covers SWIPE_PX within SWIPE_S, or null. Screen y grows downward: up is forward. */
export function swipeDir(dx: number, dy: number, seconds: number): DashDir | null {
  if (seconds > SWIPE_S || Math.hypot(dx, dy) < SWIPE_PX) return null;
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy < 0 ? 'forward' : 'back';
}

/**
 * How far one press on the practice card travelled (#552). With the pointer locked the position stays put, so the
 * movement tells the distance; it is summed as a signed net, not as a path. A click's jitter (a few pixels back and
 * forth, many times a second on a fast mouse) nets to almost nothing and still counts as a tap; a drag does not.
 */
export class PressTravel {
  private dx = 0;
  private dy = 0;
  private reach = 0;

  constructor(private readonly x: number, private readonly y: number) {}

  /** One move of the press: the pointer's position, and its movement (the only motion while the pointer is locked). */
  move(clientX: number, clientY: number, movementX: number, movementY: number) {
    this.dx += movementX || 0;
    this.dy += movementY || 0;
    this.reach = Math.max(this.reach, Math.hypot(clientX - this.x, clientY - this.y));
  }

  /** The farthest the press got from where it started, in pixels: the position, or the net movement, whichever is more. */
  get travel(): number {
    return Math.max(this.reach, Math.hypot(this.dx, this.dy));
  }
}

/** How one press on the practice card ended (#375): where it started and ended, and how far it travelled in pixels. */
export interface PressRelease { startedOnCard: boolean; endedOnCard: boolean; endedOnClose: boolean; travel: number }

/** A tap anywhere dismisses the card; a drag or scroll never does (#715). */
export function practiceReleaseCloses(r: PressRelease): boolean {
  return r.travel <= TAP_SLOP;
}

// The body button: the one touch context button that the crouch (Child's Pose) and the dash (Irimi) share
// (docs/architecture/input/TOUCH.md §1.1, issue #377). It is shown only while a practice gives one of them,
// and a press does the one that applies now. Pure and DOM-free, so the tests drive it with plain values.

import { stickDir, type DashDir } from './gestures';

/** What the body button needs to know at the moment of a press. */
export interface BodyState {
  /** The crouch stat is on (Child's Pose, Walk Slow or the Folding Tincture). */
  crouch: boolean;
  /** The dash stat is on (Irimi). */
  dash: boolean;
  /** The crouch is switched on now. */
  crouched: boolean;
  /** The touch stick, x right and y up, each in -1..1. */
  stickX: number;
  stickY: number;
  /** Seated on a tame worm's head (#648): a press is the crouch, and the crouch steps off. */
  seated?: boolean;
}

/** What a press of the body button does: switch the crouch on, switch it off, dash, or nothing. */
export type BodyChoice = 'crouch' | 'stand' | 'dash' | null;

/** The stick counts as moving past this share of its radius (the dash's flick return, gestures.ts). */
export const BODY_MOVING = 0.3;

/** Whether the body button is on screen: while a practice gives the crouch or the dash, and while seated on a tame
 *  worm's head, where it steps off (#648). */
export function bodyShown(s: Pick<BodyState, 'crouch' | 'dash' | 'crouched' | 'seated'>): boolean {
  return s.crouch || s.dash || s.crouched || !!s.seated;
}

/**
 * What a press does now, in this order: seated on a tame worm, the crouch (it steps off); crouched, it stands you up; with the dash and the stick pushed (or without
 * the crouch), it dashes; with the crouch, it kneels. So with both practices the button kneels while you stand
 * still and dashes while you move, as a slide comes out of a run in the shooters a phone player knows.
 */
export function bodyChoice(s: BodyState): BodyChoice {
  // seated on a tame worm the stick steers it: the press is always the crouch, which steps off (#648)
  if (s.seated) return 'crouch';
  if (s.crouched) return 'stand';
  const moving = Math.hypot(s.stickX, s.stickY) >= BODY_MOVING;
  if (s.dash && (moving || !s.crouch)) return 'dash';
  if (s.crouch) return 'crouch';
  return null;
}

/** The direction of a dash from the body button: the way the stick points, forward when it rests. */
export function bodyDashDir(stickX: number, stickY: number): DashDir {
  if (Math.hypot(stickX, stickY) < BODY_MOVING) return 'forward';
  // stickDir reads a pad's y, negative when pushed up; the touch stick's y is positive up
  return stickDir(stickX, -stickY);
}

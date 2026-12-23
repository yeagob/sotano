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

// ── The right button: place or the hook (Tender la mano, #1076, docs/architecture/input/README.md) ─────────────────────

/** What the right button (the `place` action: right click, LT, and on touch the use button in its hook state) needs to
 *  know at a press. */
export interface RightButtonState {
  /** Tender la mano is held (the `grapple` stat). */
  hook: boolean;
  /** Already attached: the same hook action must release or reel before placing. */
  roped?: boolean;
  /** The hand holds something to place (a block, a part or a flask: what `place` sets down). */
  holding: boolean;
  /** The aim meets a block within the placing reach (the `reach` stat): the placement zone. */
  placeZone: boolean;
}

/**
 * The one rule of the right button (owner's decisions, 2026-12-19): a block in hand in the placement zone places, exactly
 * as without the practice, and the hook never fires then; anything else, with the practice, is the hook (fire with no rope;
 * with a rope out, hold reels, release swings, a tap cuts). Without the practice the button always places (or throws, as
 * before, when nothing is in reach).
 */
export function rightButtonVerb(s: RightButtonState): 'place' | 'hook' {
  if (s.hook && s.roped) return 'hook';
  if (s.holding && s.placeZone) return 'place';
  return s.hook ? 'hook' : 'place';
}

/** What the touch use button shows (TOUCH.md §1.1): the hook while a rope is out, or while the hook can bite and the hand
 *  has no flask on top (drinking keeps its button); otherwise throw or drink as before. Placement on touch is the tap on
 *  the world, so the hook takes the use button's place and never a new one. */
export interface UseButtonState extends RightButtonState {
  /** A rope is out. */
  roped: boolean;
  /** A hookable block lies along the aim within HOOK_RANGE. */
  target: boolean;
  /** The active carried item is a flask (the use button drinks it). */
  flask: boolean;
}

export function useButtonHooks(s: UseButtonState): boolean {
  if (!s.hook) return false;
  if (s.roped) return true;
  return (s.target || !s.holding) && !s.flask && rightButtonVerb(s) === 'hook';
}

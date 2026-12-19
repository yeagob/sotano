// Shootable lights (issue #1086): a torch or a wall lamp takes an intention's hit and steps its light one notch, brighter
// for a positive intention, dimmer for a negative one. The level is a multiplier on the light's own emission (1 is the
// base), so the step and the limits are fractions of the base: a light never goes dark and never blinds. Pure: no
// three.js, so the test reads the same rule the room dressing applies.

import type { Polarity } from '../combat/polarity';

/** A light's base level: what it is when a floor, a run or a load begins. */
export const LIGHT_BASE = 1;
/** One hit moves the level by this much of the base (a quarter). */
export const LIGHT_STEP = 0.25;
/** The level never falls below a quarter of the base, nor rises above twice it. */
export const LIGHT_MIN = 0.25;
export const LIGHT_MAX = 2;
/** How far (blocks) past an intention's own radius a shot still reaches the light's point. */
export const LIGHT_REACH = 0.5;

/**
 * The level after one hit: up one step for a positive intention, down one for a negative one, clamped to the limits. A hit
 * that cannot move the level (already at a limit) returns it unchanged. The steps are counted in whole notches, so repeated
 * hits never drift off the grid (0.1 + 0.2 style rounding).
 */
export function stepLight(level: number, polarity: Polarity): number {
  const notch = Math.round(level / LIGHT_STEP) + (polarity === 'positive' ? 1 : -1);
  const next = notch * LIGHT_STEP;
  return Math.min(LIGHT_MAX, Math.max(LIGHT_MIN, next));
}

/**
 * A shot at a tutorial projector (issue #1086): the tutorial opens full screen, the same view as reading it, once. A shot
 * while one is already open does nothing more. Returns true: the shot ends at the projector either way.
 */
export function shotProjector(canvas: HTMLCanvasElement, open: boolean, show: (canvas: HTMLCanvasElement) => void): boolean {
  if (!open) show(canvas);
  return true;
}

/**
 * A shot at the face of a tutorial panel (issue #1086): a positive intention opens its tutorial full screen; a negative one
 * only darkens the sheet (tablets.ts hit) and opens nothing. Returns true: the shot ends at the panel either way.
 */
export function shotPanelFace(canvas: HTMLCanvasElement, polarity: Polarity, show: (canvas: HTMLCanvasElement) => void): boolean {
  if (polarity === 'positive') show(canvas);
  return true;
}

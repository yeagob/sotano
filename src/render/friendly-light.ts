// Friendly light (owner, 2026-12-06: "friendly entities give light too. Slight, but they give some light."): the allies that
// walk with the player, the presences that sit in the rooms and the roots' peaceful creatures give off a faint warm light,
// the same way practices do (dynamic-lights.ts). Warm is the player's: the light is `light.core`, never a projection's cold.
// A projection (faction 'projection') never gives light, and neither does a wall (the Boundary) or a dead, hidden or
// still-materialising body. Light is a candidate of the shared slots, so it loses to any practice or intention near the eye.

import { RESIDENT } from '../content/presences/castle-homes';
import { pal, type PalToken } from '../content/palette';
import type { LightCandidates } from './dynamic-lights';

/** Reach of a friend's light, in blocks (a practice reaches 3). */
export const FRIENDLY_LIGHT_RADIUS = 2.8;
/** Energy of a friend's light, 0..1 (a practice gives 0.55): slight, so a friend is seen without lighting the room. */
export const FRIENDLY_LIGHT_ENERGY = 0.3;
/** The light's colour: the warm core of the light, the same white as the ending's friends (companion-view.ts, FRIEND_WHITE). */
export const FRIENDLY_LIGHT_TOKEN: PalToken = 'light.core';
/**
 * The friend's own body glows a little with the same light, over every part (owner, 2026-12-06: "the allies give light with
 * their whole body"): this share of `FRIENDLY_LIGHT_TOKEN` as the parts' emissive, breathing with the light. Seen in a dark
 * room without a source near; slight beside a practice.
 */
export const FRIENDLY_GLOW = 0.12;
/** The breath's depth: the energy goes between (1 − depth) and 1 of its value (the practice breath's depth too). */
export const FRIENDLY_BREATH_DEPTH = 0.15;
/** The breath's angular speed in radians a second: 1.2 rad/s is about 0.19 Hz, a slow breath under the 1 Hz ceiling. */
export const FRIENDLY_BREATH_RAD = 1.2;

/** What the rule reads from an enemy: its side, its tags, and whether it lives, shows and has materialised. */
export interface FriendlyBody {
  readonly def?: string;
  readonly faction: string;
  readonly alive: boolean;
  readonly hidden: boolean;
  readonly spawning: number;
  readonly tags: ReadonlySet<string>;
}

/**
 * Does this body give a friend's light? The allies (faction 'self': escorts, the mended, the inverted), the presences and
 * the peaceful creatures (faction 'neutral' with their tag) do; a projection never does, and a body that is gone, hidden
 * or still materialising gives none.
 */
export function givesFriendlyLight(e: FriendlyBody): boolean {
  if (!e.alive || e.hidden || e.spawning > 0) return false;
  if (e.faction === 'self') return true;
  return e.faction === 'neutral' && (e.tags.has('presence') || (e.tags.has(RESIDENT) && e.def !== 'boundary') || e.tags.has('creature'));
}

/** The energy factor of a friend's breath at `time`, for the body `id`: between 1 − FRIENDLY_BREATH_DEPTH and 1. */
export function friendlyBreath(time: number, id: number): number {
  return 1 - FRIENDLY_BREATH_DEPTH * (0.5 + 0.5 * Math.sin(time * FRIENDLY_BREATH_RAD + id * 1.3));
}

/** The body fields the candidate needs: its id, its position and its height. */
export interface FriendlyLightBody extends FriendlyBody {
  readonly id: number;
  readonly body: { readonly x: number; readonly y: number; readonly z: number; readonly h: number };
}

/**
 * Adds the friends' lights of `bodies` to the candidates of a frame, at the middle of each body (its whole body gives it). Returns how many it added.
 * Nothing is allocated: the candidate arrays are reused, and the colour is a palette hex read per call.
 */
export function addFriendlyLights(cand: LightCandidates, bodies: Iterable<FriendlyLightBody>, time: number): number {
  let n = 0;
  const colour = pal(FRIENDLY_LIGHT_TOKEN);
  for (const e of bodies) {
    if (!givesFriendlyLight(e)) continue;
    const b = e.body;
    if (cand.add(b.x, b.y + 0.5 * b.h, b.z, FRIENDLY_LIGHT_RADIUS, colour, FRIENDLY_LIGHT_ENERGY * friendlyBreath(time, e.id))) n++;
  }
  return n;
}

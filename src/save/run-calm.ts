// The save point (docs/design/not-built/progression/RUN-SAVE.md §4): a run is saved only at a calm moment, so nothing
// in flight has to be saved. Pure: the Game hands a plain view of its state (Game.calmView) and this says whether the
// moment is calm, or the first reason it is not. No DOM, no three.js.

/** The Game's state the calm rule reads, as plain values. */
export interface CalmView {
  // the run is live
  sandbox: boolean;
  /** Started with a debug override (S.roots, S.mastery). */
  debug: boolean;
  /** The save record is a newer build's (read-only). */
  readOnly: boolean;
  // the player
  dead: boolean;
  /** The world the player is in: only the dungeon realm is saved (the sky, the dimension and the Sanctuary are not). */
  realm: 'dungeon' | 'sky' | 'dimension';
  sanctuaryOpen: boolean;
  onGround: boolean;
  /** The body is in an element (water, lava, fire) this frame. */
  inElement: boolean;
  falling: boolean;
  // the rooms
  roomSealed: boolean;
  /** A room's fight started and not cleared, an omen or wave under way. */
  fighting: boolean;
  challenge: boolean;
  boss: boolean;
  // things in flight
  bombs: number;
  intentions: number;
  missiles: number;
  projectiles: number;
  blasts: number;
  /** Delayed actions (`spits`) and a pending way back from the dimension (`returning`). */
  delayed: number;
  // windows and time
  /** A blocking window: a banner, offer, choice, toll or the death screen (the menu does not count). */
  window: boolean;
  /** A rite, a ceremony, a photo, a fade or a passage is running. */
  rite: boolean;
  timeScale: number;
}

export type CalmRefusal =
  | 'sandbox' | 'debug' | 'readOnly' | 'dead' | 'realm' | 'sanctuary' | 'airborne' | 'element' | 'falling'
  | 'sealed' | 'fighting' | 'challenge' | 'boss' | 'bomb' | 'intention' | 'missile' | 'projectile' | 'blast' | 'delayed'
  | 'window' | 'rite' | 'timeScale';

/** The first reason the moment is not calm, in the order of RUN-SAVE §4, or null when it is calm. */
export function calmRefusal(v: CalmView): CalmRefusal | null {
  if (v.sandbox) return 'sandbox';
  if (v.debug) return 'debug';
  if (v.readOnly) return 'readOnly';
  if (v.dead) return 'dead';
  if (v.realm !== 'dungeon') return 'realm';
  if (v.sanctuaryOpen) return 'sanctuary';
  if (!v.onGround) return 'airborne';
  if (v.inElement) return 'element';
  if (v.falling) return 'falling';
  if (v.roomSealed) return 'sealed';
  if (v.fighting) return 'fighting';
  if (v.challenge) return 'challenge';
  if (v.boss) return 'boss';
  if (v.bombs > 0) return 'bomb';
  if (v.intentions > 0) return 'intention';
  if (v.missiles > 0) return 'missile';
  if (v.projectiles > 0) return 'projectile';
  if (v.blasts > 0) return 'blast';
  if (v.delayed > 0) return 'delayed';
  if (v.window) return 'window';
  if (v.rite) return 'rite';
  if (v.timeScale !== 1) return 'timeScale';
  return null;
}

/** Whether the moment is calm (RUN-SAVE §4). */
export const isCalm = (v: CalmView): boolean => calmRefusal(v) === null;

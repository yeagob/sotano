// The great worm's drawn shape (issue #354, docs/design/built/levels/worm-desert/WORM.md), as data the view builds and
// the tests read. No THREE here.
//
// Each segment is a plate (a box) a block shorter than the spacing, so two plates never share a face; the block
// between them is a joint, narrower than the plates on every side, so no face of a joint lies in the plane of a plate's
// face either (two coplanar faces flicker: that was the clipping the owner saw). The head is a different colour from the
// body, and its whole front is a great square mouth: a dark opening framed by a lip, with sharp teeth set all round it,
// pointing in, and leaning forward so they show from the front and from the rider's place on the head.

import type { PalToken } from '../content/palette';
import { WORM } from '../entities/sand-worm';

/** The joint between two plates, along the spine (blocks). The plate drawn is the spacing less the joint. */
export const JOINT = 1;
export const PLATE_DRAWN = WORM.segLen - JOINT;
/** How far a joint sits inside the plates' faces, on every side. */
export const JOINT_INSET = 0.6;
/** A hair kept between faces that would otherwise touch, so no two faces are ever coplanar. */
export const GAP = 0.02;

export const TAPER = { flank: 0.05, back: 0.015, length: 0.015 } as const;

export function plateScale(k: number): [number, number, number] {
  const half = PLATE_DRAWN / 2, R = WORM.radius;
  return [1 - TAPER.length * k / half, 1 - TAPER.back * k / R, 1 - TAPER.flank * k / R];
}

/** The body's colours: the pale stone of the desert, a lighter top (ART-GUIDE §2, the world's side). */
export const BODY = { top: 'limestone.hi', flank: 'limestone.base', belly: 'limestone.dark' } as const satisfies Record<string, PalToken>;
/** The head's colours: a dark copper, so the head reads apart from the body by hue and value (sotano-art, owner
 *  2026-11-28), and dark enough (red at most 55) that one and two swallowed blasts (+100 red each, #648) read apart. */
export const HEAD = { top: 'darkcopper.hi', flank: 'darkcopper.base', belly: 'darkcopper.dark' } as const satisfies Record<string, PalToken>;
/** The joints, and the joints of a tame worm (the player's gold: the light that calmed it). While positive intentions
 *  calm a wild worm its joints blend from cold to this gold (#648, worm-feedback.ts wormCalmShade). */
export const JOINT_TOKEN: PalToken = 'mat.ashlar.dark';
export const TAME_JOINT_TOKEN: PalToken = 'light.gold';
export const MOUTH_TOKEN: PalToken = 'ink.void';
export const TOOTH_TOKEN: PalToken = 'bone.paper';

/** The lip framing the mouth: its width (blocks), and the depth of the frame at the front of the head. */
export const LIP = { width: 1.4, depth: 1 } as const;
/** How far the dark inside of the mouth sits behind the face. */
export const MOUTH_RECESS = 0.5;
/** Half the mouth's square opening: the face less the lip. */
export const MOUTH_HALF = WORM.radius - LIP.width;

/** A tooth in the head's frame: x forward (the face is at x = PLATE_DRAWN / 2), y up, z across. Its base sits on the lip's
 *  inner edge and it points along (dx, dy, dz), a unit vector: in toward the mouth's centre and leaning forward, so its
 *  tip stands out of the face, seen from the front and from the head's top. */
export interface Tooth { x: number; y: number; z: number; dx: number; dy: number; dz: number; length: number }

/** Teeth a side of the square opening. */
export const TEETH_PER_SIDE = 8;
const TOOTH_LENGTH = 2;
/** The forward lean of a tooth, against 1 inward. */
const LEAN = 0.8;

/** The teeth set all round the opening, on its four sides, each pointing in toward the mouth's centre. */
export function mouthTeeth(): Tooth[] {
  const out: Tooth[] = [];
  const h = MOUTH_HALF, x = PLATE_DRAWN / 2 - 0.3, n = Math.hypot(1, LEAN), f = LEAN / n, i1 = 1 / n;
  for (let i = 0; i < TEETH_PER_SIDE; i++) {
    const s = -h + (2 * h) * (i + 0.5) / TEETH_PER_SIDE;
    out.push({ x, y: h, z: s, dx: f, dy: -i1, dz: 0, length: TOOTH_LENGTH });   // upper jaw, pointing down
    out.push({ x, y: -h, z: s, dx: f, dy: i1, dz: 0, length: TOOTH_LENGTH });   // lower jaw, pointing up
    out.push({ x, y: s, z: h, dx: f, dy: 0, dz: -i1, length: TOOTH_LENGTH });   // one side, pointing across
    out.push({ x, y: s, z: -h, dx: f, dy: 0, dz: i1, length: TOOTH_LENGTH });   // the other side
  }
  return out;
}

/** How far each jaw moves toward the other when the jaw value is `jaw` (1 wide open, 0 shut): they meet in the middle. */
export function jawShut(jaw: number): number {
  return (1 - Math.max(0, Math.min(1, jaw))) * (MOUTH_HALF - 0.3);
}

/**
 * The cobra's ground marker (owner: where the head will fall). A warning is yellow (DECISIONS: the warning of a hurting
 * blow is attack.warn.base), with a dark border so it reads on the pale sand and under colour-blindness, where the
 * yellow alone is close to the sand. Built at radius 1, scaled to the crush's radius: the ring from INNER to OUTER of
 * it, its border EDGE wide on each side, a dot at the centre once it locks. It lies a hair over the sand and pulses at
 * MARKER_PULSE_HZ, under the 3 Hz rule.
 */
export const MARKER_FILL: PalToken = 'attack.warn.base';
export const MARKER_BORDER: PalToken = 'ink.void';
export const MARKER_RING: readonly [number, number, number] = [0.82, 1, 0.06];
export const MARKER_DOT = 0.12;
export const MARKER_LIFT = 0.04;
export const MARKER_PULSE_HZ = 2;

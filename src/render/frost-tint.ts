// The frost coat (issue #674): while a being is frozen, its body shows frost white. One rule for every being drawn
// from a voxel model (a projection, a boss, a creature, an ally, a presence), applied in Enemies.draw through
// paintAllied, so a new kind gets it with no code of its own. The coat is a pure function of the being's `frozen`
// seconds: it is on while they are above zero, off the frame they reach zero, and a refresh (more seconds while
// frozen) never turns it off. Ledger: docs/art/DECISIONS.md §8.12; light: docs/art/LIGHTING.md §5.

import * as THREE from 'three';
import { pal } from '../content/palette';

/** The frost every coated part is mixed toward. */
export const FROST_WHITE = new THREE.Color(pal('cold.white'));
/** How far each coated part goes toward frost white, in sRGB: half, so two parts keep half their value difference
 *  and the body's detail still reads (a flat white shape is what the owner ruled out). */
export const FROST_MIX = 0.5;
/** A faint cold lift over the coated parts, so the coat still reads in a dark room and under a torch. It is not a
 *  light: it lights nothing around the body. */
export const FROST_GLOW = new THREE.Color(pal('cold.body')).multiplyScalar(0.18);

/** The being is frozen now: the only thing the coat reads. */
export const isFrosted = (s: { readonly frozen: number }) => s.frozen > 0;

/** The parts that take the coat: the lit body boxes. A light (an eye, a tell, a core) keeps its own colour, and so does
 *  an inlay (a socket, a flush mark set into a face), so the eyes and the marks stay readable on the frosted body. */
export const takesFrost = (p: { glow?: boolean; inlay?: boolean }) => !p.glow && !p.inlay;

const own = { r: 0, g: 0, b: 0 };
const frost = { r: 0, g: 0, b: 0 };

/** `out` = `base` under the coat (`out` may be `base`). */
export function frostColour(base: THREE.Color, out: THREE.Color): THREE.Color {
  base.getRGB(own, THREE.SRGBColorSpace);
  FROST_WHITE.getRGB(frost, THREE.SRGBColorSpace);
  return out.setRGB(
    own.r + (frost.r - own.r) * FROST_MIX,
    own.g + (frost.g - own.g) * FROST_MIX,
    own.b + (frost.b - own.b) * FROST_MIX,
    THREE.SRGBColorSpace,
  );
}

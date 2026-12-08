// The player's near light (issue #619): in a completely dark place the player carries a faint warm light that shows the
// blocks and objects within about one block of them, and nothing farther. It is the player's own light, so it is warm
// (`light.hot`), never a projection's cold, and it is one candidate of the shared dynamic lights (dynamic-lights.ts):
// no scene light, no shadows, no new uniform, no per-frame allocation. Its strength falls to nothing where the rooms'
// own fires already light the spot (`RoomLight.firelight`), so a lit room gets no extra light from it.
// The living record of every number is docs/art/LIGHTING.md (§5, the player's near light); change it in the same change.

import { pal, type PalToken } from '../content/palette';
import type { LightCandidates } from './dynamic-lights';

/**
 * Reach of the near light, in blocks. The shader's falloff is (1 − d²/R²)², so a block away (d = 1 at the light's height)
 * it is at 0.7 of full strength, at two blocks it is under 0.2, and it is gone at R. A practice reaches 3.
 */
export const PLAYER_LIGHT_RADIUS = 2.5;
/** Energy of the near light at full darkness, 0..1: slight, so the blocks next to the player are readable and a room is not lit. */
export const PLAYER_LIGHT_ENERGY = 0.3;
/** Height of the light above the player's feet, in blocks: about the chest, where a hand-held light would be. */
export const PLAYER_LIGHT_HEIGHT = 1.0;
/** The light's colour: the player's own warm light (a palette token; warm is the player's, ART-GUIDE §5). */
export const PLAYER_LIGHT_TOKEN: PalToken = 'light.hot';
/**
 * The fire light at which the near light is gone (see `RoomLight.firelight`). Below it the light fades in smoothly: a spot
 * one block from a lamp (energy 1) is lit well past this and gets none, a spot four blocks away gets most of it.
 */
export const FIRE_SHADE = 0.25;

export const PLAYER_LIGHT_HEX = pal(PLAYER_LIGHT_TOKEN);

/**
 * The near light's energy for a spot lit by `firelight` (the fire light there): PLAYER_LIGHT_ENERGY in full darkness, falling
 * smoothly to 0 at FIRE_SHADE and above. Pure.
 */
export function playerLightEnergy(firelight: number): number {
  const lit = Math.min(1, Math.max(0, firelight / FIRE_SHADE));
  const k = lit * lit * (3 - 2 * lit);
  return PLAYER_LIGHT_ENERGY * (1 - k);
}

/**
 * Adds the near light of the player's body at (x, y, z) (feet) to the candidates of this frame, when the spot is dark
 * enough. Returns true when a candidate was added; in a lit spot it adds nothing (the energy is 0 and `add` refuses it).
 */
export function addPlayerLight(cand: LightCandidates, x: number, y: number, z: number, firelight: number): boolean {
  const energy = playerLightEnergy(firelight);
  return cand.add(x, y + PLAYER_LIGHT_HEIGHT, z, PLAYER_LIGHT_RADIUS, PLAYER_LIGHT_HEX, energy);
}

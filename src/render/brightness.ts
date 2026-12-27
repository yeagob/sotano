// The Graphics page's brightness (issue #906, owner: "mobile is too dark"). The setting is an integer from -50 (50 % darker)
// to +50 (50 % brighter). Its multiplier m = 1 + value / 100 scales the rooms' ambient light (room-light.ts), and above
// m = 1 the light sources (torches, fires, practice and intention lights) emit less, switching off once the room is
// already well lit. Visual only: no block, no collision, no seed stream. The living record is docs/art/LIGHTING.md (§3, §4).

/** The slider's range, in whole steps (the arrow keys and the − and + buttons move by one step). */
export const BRIGHTNESS_MIN = -50;
export const BRIGHTNESS_MAX = 50;
export const BRIGHTNESS_STEP = 5;
/** The default on a desktop (today's light) and on a touch device (a phone starts 15 % brighter). */
export const BRIGHTNESS_DESKTOP = 0;
export const BRIGHTNESS_TOUCH = 15;
/** The lowest ambient the shade is ever given: never black. */
export const AMBIENT_MIN = 0.01;
/** The ambient's ceiling: full light. */
export const AMBIENT_MAX = 1;
/** The multiplier at which every light source has switched off (brightness +40): a room that bright needs no torch. */
export const SOURCE_OFF = 1.4;
export const EVEN_AMBIENT = 0.52;
export const EVEN_FLATTEN = 0.6;

/** A brightness value clamped to the range (a non-number reads as the desktop default). */
export function clampBrightness(v: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return BRIGHTNESS_DESKTOP;
  return Math.min(BRIGHTNESS_MAX, Math.max(BRIGHTNESS_MIN, Math.round(v)));
}

/**
 * The multiplier m = 1 + value / 100, from 0.5 (the darkest) to 1.5 (the brightest). Written as (100 + value) / 100 so that
 * the division is correctly rounded: brightness +40 is exactly the double of SOURCE_OFF, 1.4.
 */
export function brightnessMultiplier(v: number): number {
  return (100 + clampBrightness(v)) / 100;
}

/**
 * The room's ambient light at multiplier m: the floor's own ambient times m, kept between AMBIENT_MIN and AMBIENT_MAX. At
 * the bottom of the range it is half the floor's own ambient, so no floor goes black.
 */
export function ambientAt(base: number, m: number): number {
  return Math.min(AMBIENT_MAX, Math.max(AMBIENT_MIN, base * m));
}

/**
 * The emission of every light source at multiplier m: 1 at m ≤ 1, falling smoothly as 1 − t² with t = (m − 1) / (SOURCE_OFF − 1),
 * and exactly 0 at or past SOURCE_OFF (the sources are switched off, not merely dimmed).
 */
export function lightSourceScale(m: number): number {
  if (!(m > 1)) return 1;
  if (m >= SOURCE_OFF) return 0;
  const t = (m - 1) / (SOURCE_OFF - 1);
  return 1 - t * t;
}

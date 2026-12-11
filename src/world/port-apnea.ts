import { AIR, MAT } from '../content/materials';
import { SEA } from './void';

// Wave Gate: the village marks the single breath that carries you through to still water.
export const PORT_DIVE = { u: 37, w: 6, d: -7, mouth: 12 } as const;
export const DEEP_PORT_DIVE = { ...PORT_DIVE, d: -14, mouth: 11 } as const;
const { u: AXIS, w: RING, mouth: END } = PORT_DIVE;
const DECK = SEA + 2;
const FLOOR = PORT_DIVE.d - 1;
const ROOF = -3;

/** A tiny extension of the native seabed, so every seed wets the same cave mouth.
 * Undefined outside this pocket, and consulted only by the expanded-port generator. */
export function portApneaSeabed(u:number,w:number, deep = false): number | undefined {
  const end = deep ? DEEP_PORT_DIVE.mouth : END, floor = deep ? DEEP_PORT_DIVE.d - 1 : FLOOR;
  return Math.abs(u-AXIS)<=3 && w>=RING-2 && w<=end+2 ? floor : undefined;
}

/** Bounded, sculpted voxels use existing palettes; the flooded interior stays native sea.
 * Nothing overrides water with AIR under the sea line. The recovered practice sits under the
 * wave itself, but the cap makes you follow the ridge and turn beneath its far arch. */
export function portApneaCell(u: number, d: number, w: number, deep = false): number {
  const FLOOR = deep ? DEEP_PORT_DIVE.d - 1 : PORT_DIVE.d - 1;
  const END = deep ? DEEP_PORT_DIVE.mouth : PORT_DIVE.mouth;
  const x = u - AXIS, z = w - RING, a = Math.abs(x), b = Math.abs(z);
  if (d >= FLOOR && d <= ROOF + 2 && a <= 2 && w >= RING - 2 && w <= END) {
    if (d === FLOOR) return MAT.flagstone;
    if (d < ROOF && (a === 2 || w <= RING - 2)) {
      return (w === END || d === ROOF - 1 && (w - RING) % 4 === 0) ? MAT.palestone : MAT.wetbrick;
    }
    if (d === ROOF && (w !== END || a !== 0)) return w === END - 1 || w > RING && (w === END - 3 || w === END - 6) && a === 0 ? MAT.palestone : MAT.wetbrick;
  }
  if (d > SEA && a <= 3 && w >= RING - 4 && w <= RING + 4) {
    // At upper deck level carve the plunge gap before the underlying house-gangway sampler.
    if (d === DECK && a <= 1 && b <= 1) return AIR;
    if (d === DECK) return b <= 2 && a <= 2 ? MAT.palestone : MAT.raftwood;
    // Curl of a breaking wave. White foam is the stone's color, never a shader tint/glow.
    // The highest curl overhangs the plunge line, but the ring itself is open to bodies.
    if (x === 0 || x === 1) {
      const row = d - DECK;
      if ((z === -2 && row >= 1 && row <= 5) ||
          (z === 2 && row >= 1 && row <= 3) ||
          (z === -3 && row >= 2 && row <= 4) ||
          (row === 5 && z >= -2 && z <= 2) ||
          (row === 6 && z >= -1 && z <= 2) ||
          (row === 7 && z >= 0 && z <= 1)) {
        return row >= 6 || (x === 0 && (z === 2 || row === 5)) ? MAT.palestone : MAT.flagstone;
      }
    }
  }
  return -1;
}

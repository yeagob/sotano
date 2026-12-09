import { AIR, MAT } from '../content/materials';
import { SEA } from './void';

// Wave Gate: the village marks the single breath that carries you through to still water.
export const PORT_DIVE = { u: 37, w: 6, d: -7, mouth: 12 } as const;
const { u: AXIS, w: RING, mouth: END } = PORT_DIVE;
const DECK = SEA + 2;
const FLOOR = PORT_DIVE.d - 1;
const ROOF = -3;

/** A tiny extension of the native seabed, so every seed wets the same cave mouth.
 * Undefined outside this pocket, and consulted only by the expanded-port generator. */
export function portApneaSeabed(u:number,w:number): number | undefined {
  return Math.abs(u-AXIS)<=3 && w>=RING-2 && w<=END+2 ? FLOOR : undefined;
}

/** Bounded, sculpted voxels use existing palettes; the flooded interior stays native sea.
 * Nothing overrides water with AIR under the sea line. The recovered practice sits under the
 * wave itself, but the cap makes you follow the ridge and turn beneath its far arch. */
export function portApneaCell(u: number, d: number, w: number, westCoast = false): number {
  const x = u - AXIS, z = w - RING, a = Math.abs(x), b = Math.abs(z);
  if (d >= FLOOR && d <= ROOF + 2 && a <= 2 && w >= RING - 2 && w <= END) {
    // West pier: weathered natural bed and dark soffit make a readable roof boundary,
    // without changing a single underwater collision or water cell.
    if (d === FLOOR) return westCoast && b > 1 && (x + w) % 4 === 0 ? MAT.stone : MAT.flagstone;
    if (d < ROOF && (a === 2 || w <= RING - 2)) {
      if (westCoast) {
        if (w === END) return d === ROOF - 1 || d === FLOOR + 1 ? MAT.palestone : MAT.flagstone;
        return w <= RING || (x + d + w) % 4 === 0 ? MAT.stone : MAT.wetbrick;
      }
      return (w === END || d === ROOF - 1 && (w - RING) % 4 === 0) ? MAT.palestone : MAT.wetbrick;
    }
    if (d === ROOF && (w !== END || a !== 0)) {
      if (westCoast) return w === END - 1 && a !== 0 ? MAT.palestone : a === 2 ? MAT.stone : MAT.slate;
      return w === END - 1 || w > RING && (w === END - 3 || w === END - 6) && a === 0 ? MAT.palestone : MAT.wetbrick;
    }
  }
  if (d > SEA && a <= 3 && w >= RING - 4 && w <= RING + 4) {
    // At upper deck level carve the plunge gap before the underlying house-gangway sampler.
    if (d === DECK && a <= 1 && b <= 1) return AIR;
    if (westCoast) return westPierAt(x, d - DECK, z);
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

function westPierAt(x: number, h: number, z: number): number {
  const b = Math.abs(z);
  if (h === 0) {
    // Continue the timber dock around the well. Only its landward edge is
    // pale, like a quay step worn by people crossing the same spot.
    return (x === -2 && b <= 1) || (x === 2 && b === 2) ? MAT.palestone : MAT.raftwood;
  }
  if (h < 0) return -1;
  // Short mooring posts tie this to the existing stilt construction. They
  // sit on outer corners, never in the well or the daily walk to the houses.
  if (h === 1 && ((x === 2 || x === -1) && b === 2)) return MAT.log;
  if (x === 3 && z === 0 && h <= 5) return MAT.log;
  if (x !== 2) return -1;
  // Front elevation of the harbour anchor. A low stone socket holds the old
  // pale carving. Its open eye and two upturned flukes read without colour.
  if (h === 1 && b <= 1) return MAT.slate;
  if ((h === 2 && b <= 1) || (h === 3 && b <= 2) ||
      (h === 4 && (b === 0 || b === 2)) || (h === 5 && b <= 1) ||
      (h === 6 && b === 1) || (h === 7 && b <= 1)) return MAT.palestone;
  return -1;
}

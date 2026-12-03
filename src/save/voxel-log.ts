// The play-write log's codec (docs/design/not-built/progression/RUN-SAVE.md §7). Pure: no DOM, no three.js.
//
// A log is a list of (index, material) pairs, strictly increasing by index, as `VoxelWorld.loggedCells()` gives them.
// Each entry is the gap from the previous index (minus one, so an adjacent cell costs one byte) as an unsigned
// LEB128 varint (seven bits a byte, the high bit says "more bytes follow"), then one byte of material.
// An index below 2^28 costs at most four varint bytes, so an entry costs at most five bytes before compression.

/** One logged cell: the voxel index and the material it holds. */
export type VoxelLogEntry = readonly [index: number, material: number];

/** The largest index a varint of four bytes holds (2^28 - 1): every world the game builds is far below it. */
export const VOXEL_LOG_MAX_INDEX = 2 ** 28 - 1;

/** The bytes one entry costs at most (for indices up to `VOXEL_LOG_MAX_INDEX`): four varint bytes and the material. */
export const VOXEL_LOG_MAX_ENTRY_BYTES = 5;

function varintLength(v: number): number {
  let n = 1;
  while (v >= 0x80) { v = Math.floor(v / 0x80); n++; }
  return n;
}

/** Encodes a log. Throws a RangeError for entries that are not strictly increasing or are out of range: the log comes
 *  from the world, so a bad entry is a bug, not a bad file. */
export function encodeVoxelLog(entries: readonly VoxelLogEntry[]): Uint8Array {
  let size = 0, prev = -1;
  for (const [i, m] of entries) {
    if (!Number.isInteger(i) || i <= prev || i > VOXEL_LOG_MAX_INDEX) throw new RangeError(`voxel log: bad index ${i} after ${prev}`);
    if (!Number.isInteger(m) || m < 0 || m > 255) throw new RangeError(`voxel log: bad material ${m}`);
    size += varintLength(i - prev - 1) + 1;
    prev = i;
  }
  const out = new Uint8Array(size);
  let pos = 0; prev = -1;
  for (const [i, m] of entries) {
    let gap = i - prev - 1;
    while (gap >= 0x80) { out[pos++] = (gap % 0x80) | 0x80; gap = Math.floor(gap / 0x80); }
    out[pos++] = gap;
    out[pos++] = m;
    prev = i;
  }
  return out;
}

/** Decodes a log, or returns null when the bytes are not one (a truncated entry, a varint of more than four bytes,
 *  an index past `VOXEL_LOG_MAX_INDEX`). A null never throws: a bad save is discarded, not crashed on. */
export function decodeVoxelLog(bytes: Uint8Array): VoxelLogEntry[] | null {
  const out: VoxelLogEntry[] = [];
  let pos = 0, prev = -1;
  while (pos < bytes.length) {
    let gap = 0, mul = 1, n = 0, more = true;
    while (more) {
      if (pos >= bytes.length || n === 4) return null;
      const b = bytes[pos++];
      gap += (b & 0x7f) * mul;
      mul *= 0x80; n++;
      more = (b & 0x80) !== 0;
    }
    if (pos >= bytes.length) return null;
    const i = prev + 1 + gap;
    if (i > VOXEL_LOG_MAX_INDEX) return null;
    out.push([i, bytes[pos++]]);
    prev = i;
  }
  return out;
}

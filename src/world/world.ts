// Voxel world: a flat array split into CHUNK³ chunks for meshing.
// In M0 the world is small and fits in memory; the "generator + deltas" model from
// docs/TECHNICAL.md §5.1 arrives with floor streaming (M3).

import { elemByte } from '../content/elements';
import { AIR, mat } from '../content/materials';
import type { Mountains } from './mountains';
import type { VoxelSpace } from './space';

export const CHUNK = 16;

/** The dungeon's world (docs/architecture/SKY.md §3.1): the flat-array `VoxelSpace`. */
export class VoxelWorld implements VoxelSpace {
  readonly data: Uint8Array;
  /** Elements (docs/architecture/ELEMENTS.md §9.1): one byte per voxel (content/elements.ts), 0 = none.
   *  Stored in CHUNK³ blocks, each allocated only when an element is first written there (null reads as 0), so a
   *  world with few elements costs little (read them with `elemAt` / `elemAtIndex`, write them with `setElemByte` or,
   *  for raw generation writes, `elemPut`). A cell holding an element is air in `data`, so nothing that asks `solid()` sees it. */
  private readonly elemBlocks: (Uint8Array | null)[];
  /** Called after any block or element change (the element scheduler wakes the cell). */
  onChange: ((x: number, y: number, z: number) => void) | null = null;
  /** Remaining HP of damaged blocks (only the ones that were hit). Key = voxel index. */
  readonly damaged = new Map<number, number>();
  readonly dirty = new Set<string>();
  /** Chunks whose element mesh is stale (meshed on their own budget, so a flood never delays blocks). */
  readonly elemDirty = new Set<string>();
  /** Bumped on every element change (flow fields avoid hazards that just appeared). */
  elemVersion = 0;
  /** Bumped on every change (navigation caches compare against it). */
  version = 0;
  readonly ncx: number; readonly ncy: number; readonly ncz: number;
  /** The ground outside the array (the surface and its mountains, issue #10): a formula, read-only for now. */
  terrain: Mountains | null = null;
  /** Play-write log (RUN-SAVE §7): on while the run is played, off while the world is generated. */
  private logOn = false;
  /** Open generation scopes (`generate`): writes inside them are generation writes, never logged. */
  private genDepth = 0;
  /** The logged cells: index → the material the generator gave it (its baseline). A cell is logged while it differs
   *  from its baseline, or while play holds a solid block in it (a placement, as the sky's `Placed` kind): a cell that
   *  play set back to air where the generator left air is not logged. */
  private readonly played = new Map<number, number>();
  /** Retired dressing keeps its old generator material for the save fingerprint, but is not a play edit. */
  private readonly retired = new Map<number, number>();

  constructor(readonly sx: number, readonly sy: number, readonly sz: number) {
    this.data = new Uint8Array(sx * sy * sz);
    this.ncx = Math.ceil(sx / CHUNK); this.ncy = Math.ceil(sy / CHUNK); this.ncz = Math.ceil(sz / CHUNK);
    this.elemBlocks = new Array(this.ncx * this.ncy * this.ncz).fill(null);
  }

  /** Starts recording play's writes: from now on every block write made by play is logged. */
  enableLog(): void { this.logOn = true; }
  disableLog(): void { this.logOn = false; }

  /** Runs `fn` as generation (carving a floor, growing a tree story, the staircase): its writes are never logged, and
   *  each one forgets a logged index it overwrites, so a later carve wins as it did in the live run. */
  generate<T>(fn: () => T): T {
    this.genDepth++;
    try { return fn(); } finally { this.genDepth--; }
  }

  /** Whether a generated fixture still stands on its original, untouched block. */
  untouched(x: number, y: number, z: number): boolean {
    return !this.played.has(this.idx(x, y, z));
  }

  /** The play-write log: every logged cell as (index, current material), sorted by index. */
  loggedCells(): [number, number][] {
    return [...this.played.keys()].sort((a, b) => a - b).map(i => [i, this.data[i]]);
  }

  /** The material the generator gave a cell: a logged cell's baseline, else its current material (an unlogged cell
   *  holds what generation left there). A floor's fingerprint reads this, so play before a carve does not change it. */
  generatedAt(i: number): number {
    if (this.retired.size) {
      const legacy = this.retired.get(i);
      if (legacy !== undefined) return legacy;
    }
    if (!this.played.size) return this.data[i];
    const base = this.played.get(i);
    return base === undefined ? this.data[i] : base;
  }

  /** Clears a known decorative generator block without changing fingerprints or creating a player edit. */
  retireDressing(i: number, material: number): void {
    if (material === AIR || this.data[i] !== material || this.played.has(i)) return;
    this.writeBlock(i, AIR, false);
    this.retired.set(i, material);
    const [x, y, z] = this.coords(i);
    this.settle(x, y, z, i, AIR);
  }

  /** The material the generator gave a cell, read by generation's own decisions (out of the box: `get`). Play edits
   *  do not reach it, so a regenerated world makes the same decisions as the live one did (RUN-SAVE §7). */
  genGet(x: number, y: number, z: number): number {
    return this.inside(x, y, z) ? this.generatedAt(this.idx(x, y, z)) : this.get(x, y, z);
  }

  /** Writes saved log entries back onto a freshly generated world, as play writes (the cells then keep the log
   *  rule of `played`). Entries outside the box or with a bad material are skipped. Returns the cells that changed. */
  applyLog(entries: Iterable<readonly [number, number]>): number {
    let changed = 0;
    for (const [i, m] of entries) {
      if (!Number.isInteger(i) || i < 0 || i >= this.data.length || !Number.isInteger(m) || m < 0 || m > 255) continue;
      const base = this.data[i];
      if (m === base) { if (m !== AIR) this.played.set(i, base); continue; }
      this.writeBlock(i, m, true);
      const [x, y, z] = this.coords(i);
      this.settle(x, y, z, i, m);
      changed++;
    }
    return changed;
  }

  /** The one write path of the block array: every write to `data` goes through here (play, generation and the
   *  replay of the log). `play` is a play write: by default, while the log is on and no generation scope is open. */
  writeBlock(i: number, m: number, play = this.logOn && this.genDepth === 0): void {
    if (!play) {
      // a generation write forgets a logged index it overwrites
      if (this.played.size) this.played.delete(i);
      if (this.retired.size) this.retired.delete(i);
      this.data[i] = m;
      return;
    }
    const old = this.data[i];
    if (old === m && !this.played.has(i)) return;
    const base = this.played.get(i) ?? old;
    this.data[i] = m;
    if (m !== base || m !== AIR) this.played.set(i, base); else this.played.delete(i);
  }

  inside(x: number, y: number, z: number) {
    return x >= 0 && y >= 0 && z >= 0 && x < this.sx && y < this.sy && z < this.sz;
  }
  damageKey(x: number, y: number, z: number): number {
    if (this.inside(x, y, z)) return this.idx(x, y, z);
    return -1 - ((x + 16384) + 32768 * (y + 1024 * (z + 16384)));
  }
  idx(x: number, y: number, z: number) { return x + this.sx * (y + this.sy * z); }
  /** The cell of a voxel index or an outside-terrain damage key. */
  coords(i: number): [number, number, number] {
    if (i < 0) {
      const n = -1 - i, x = n % 32768, yz = Math.floor(n / 32768);
      return [x - 16384, yz % 1024, Math.floor(yz / 1024) - 16384];
    }
    return [i % this.sx, Math.floor(i / this.sx) % this.sy, Math.floor(i / (this.sx * this.sy))];
  }
  /** The material at a voxel index or outside-terrain damage key. */
  getAt(i: number): number {
    if (i < 0) { const [x, y, z] = this.coords(i); return this.get(x, y, z); }
    return this.data[i];
  }
  /** The element byte at a voxel index (no bounds check). */
  elemAtIndex(i: number): number { const [x, y, z] = this.coords(i); return this.elemAt(x, y, z); }

  get(x: number, y: number, z: number): number {
    if (this.inside(x, y, z)) return this.data[this.idx(x, y, z)];
    return this.terrain && y >= 0 && y < this.sy ? this.terrain.block(x, y, z) : AIR;
  }
  solid(x: number, y: number, z: number) { return this.get(x, y, z) !== AIR; }

  breakable(x: number, y: number, z: number): boolean {
    return this.inside(x, y, z) || !!this.terrain?.breakable(x, y, z);
  }

  /** Sets a block and marks its chunk for remeshing (plus neighbours when it sits on a border). */
  set(x: number, y: number, z: number, m: number) {
    if (!this.inside(x, y, z)) {
      if (!this.breakable(x, y, z) || this.get(x, y, z) === m) return;
      this.damaged.delete(this.damageKey(x, y, z));
      this.terrain!.except(x, y, z, m, m !== AIR);
      this.version++;
      this.markDirty(x, y, z);
      this.onChange?.(x, y, z);
      return;
    }
    const i = this.idx(x, y, z);
    const same = this.data[i] === m;
    this.writeBlock(i, m);
    if (!same) this.settle(x, y, z, i, m);
  }

  /** What a changed block leaves behind (its element, its crack, its meshes, the elements beside it): the part of
   *  `set` after the write itself, shared with the replay of the log. */
  private settle(x: number, y: number, z: number, i: number, m: number) {
    // a solid block displaces whatever element was there
    if (m !== AIR && this.elemOf(x, y, z)) { this.elemWrite(x, y, z, 0); this.elemVersion++; this.markElemDirty(x, y, z); }
    this.damaged.delete(i);
    this.version++;
    this.markDirty(x, y, z);
    // fluid faces against this block appear or disappear
    if (this.elemAt(x + 1, y, z) || this.elemAt(x - 1, y, z) || this.elemAt(x, y + 1, z) || this.elemAt(x, y - 1, z)
      || this.elemAt(x, y, z + 1) || this.elemAt(x, y, z - 1)) this.markElemDirty(x, y, z);
    this.onChange?.(x, y, z);
  }

  /** The element byte at a cell, 0 outside the world. */
  elemAt(x: number, y: number, z: number): number {
    if (this.inside(x, y, z)) return this.elemOf(x, y, z);
    return this.terrain && y >= 0 && y < this.sy ? this.terrain.elemAt(x, y, z) : 0;
  }

  /** The element byte of a cell inside the array (no bounds check). */
  private elemOf(x: number, y: number, z: number): number {
    const b = this.elemBlocks[this.elemChunkId(x, y, z)];
    return b ? b[this.elemLocal(x, y, z)] : 0;
  }

  /** Writes an element byte into a cell inside the array; a zero into a block that was never allocated does nothing. */
  private elemWrite(x: number, y: number, z: number, v: number) {
    const c = this.elemChunkId(x, y, z);
    let b = this.elemBlocks[c];
    if (!b) { if (!v) return; b = new Uint8Array(CHUNK * CHUNK * CHUNK); this.elemBlocks[c] = b; }
    b[this.elemLocal(x, y, z)] = v;
  }

  private elemChunkId(x: number, y: number, z: number): number {
    return Math.floor(x / CHUNK) + this.ncx * (Math.floor(y / CHUNK) + this.ncy * Math.floor(z / CHUNK));
  }

  private elemLocal(x: number, y: number, z: number): number {
    return (x % CHUNK) + CHUNK * ((y % CHUNK) + CHUNK * (z % CHUNK));
  }

  /** Raw element write at a voxel index, for generation (no dirty mark, no change hook): the same storage rule as
   *  `setElemByte`, which also marks the chunk and calls `onChange`. */
  elemPut(i: number, v: number): void {
    const [x, y, z] = this.coords(i);
    this.elemWrite(x, y, z, v);
  }

  /** A dense copy of the whole element layer, one byte per voxel in `idx` order (for tests and checks; it allocates
   *  the full volume). */
  elemSnapshot(): Uint8Array {
    const out = new Uint8Array(this.sx * this.sy * this.sz);
    for (let c = 0; c < this.elemBlocks.length; c++) {
      const b = this.elemBlocks[c];
      if (!b) continue;
      const cx = c % this.ncx, cy = Math.floor(c / this.ncx) % this.ncy, cz = Math.floor(c / (this.ncx * this.ncy));
      for (let lz = 0; lz < CHUNK; lz++) for (let ly = 0; ly < CHUNK; ly++) for (let lx = 0; lx < CHUNK; lx++) {
        const x = cx * CHUNK + lx, y = cy * CHUNK + ly, z = cz * CHUNK + lz;
        if (x < this.sx && y < this.sy && z < this.sz) out[this.idx(x, y, z)] = b[lx + CHUNK * (ly + CHUNK * lz)];
      }
    }
    return out;
  }

  /** Bytes the element layer holds now: the allocated blocks, CHUNK³ each. */
  elemBytes(): number {
    let n = 0;
    for (const b of this.elemBlocks) if (b) n += b.byteLength;
    return n;
  }

  /** Puts an element in an air cell (kind 0 clears it). Ignored inside solid blocks. */
  setElem(x: number, y: number, z: number, kind: number, level: number, falling = false) {
    this.setElemByte(x, y, z, elemByte(kind, level, falling));
  }

  setElemByte(x: number, y: number, z: number, v: number) {
    if (!this.inside(x, y, z)) return;
    const i = this.idx(x, y, z);
    const was = this.elemOf(x, y, z);
    if (was === v || (v && this.data[i] !== AIR)) return;
    // light sources (lava, fire) coming or going re-bake the warm glow on the blocks around them
    if (glows(was) !== glows(v)) this.markDirty(x, y, z);
    this.elemWrite(x, y, z, v);
    this.elemVersion++;
    this.markElemDirty(x, y, z);
    this.onChange?.(x, y, z);
  }

  /** Whether a chunk column is the terrain's, outside the array (`ChunkRenderer` streams it). */
  outerChunk(cx: number, cz: number): boolean {
    return !!this.terrain && this.terrain.outside(cx, cz);
  }

  /** The terrain's chunks to mesh within `radius` blocks of (x, z), nearest first. */
  outerChunksNear(x: number, z: number, radius: number, deep = false): [number, number, number][] {
    return this.terrain ? this.terrain.chunksNear(x, z, radius, deep) : [];
  }

  outerVersion(): number {
    return this.terrain ? this.terrain.editVersion : 0;
  }

  markElemDirty(x: number, y: number, z: number) {
    const cx = Math.floor(x / CHUNK), cy = Math.floor(y / CHUNK), cz = Math.floor(z / CHUNK);
    this.elemDirty.add(chunkKey(cx, cy, cz));
    // a fluid's faces depend on its neighbours across the border
    const lx = x - cx * CHUNK, ly = y - cy * CHUNK, lz = z - cz * CHUNK;
    if (lx === 0 && cx > 0) this.elemDirty.add(chunkKey(cx - 1, cy, cz));
    if (lx === CHUNK - 1 && cx < this.ncx - 1) this.elemDirty.add(chunkKey(cx + 1, cy, cz));
    if (ly === 0 && cy > 0) this.elemDirty.add(chunkKey(cx, cy - 1, cz));
    if (ly === CHUNK - 1 && cy < this.ncy - 1) this.elemDirty.add(chunkKey(cx, cy + 1, cz));
    if (lz === 0 && cz > 0) this.elemDirty.add(chunkKey(cx, cy, cz - 1));
    if (lz === CHUNK - 1 && cz < this.ncz - 1) this.elemDirty.add(chunkKey(cx, cy, cz + 1));
  }

  markDirty(x: number, y: number, z: number) {
    for (const k of this.keysAround(x, y, z)) this.dirty.add(k);
  }

  keysAround(x: number, y: number, z: number): string[] {
    const cx = Math.floor(x / CHUNK), cy = Math.floor(y / CHUNK), cz = Math.floor(z / CHUNK);
    const keys = [chunkKey(cx, cy, cz)];
    const lx = x - cx * CHUNK, ly = y - cy * CHUNK, lz = z - cz * CHUNK;
    // a change on the array's rim also changes the terrain's faces across it
    const outer = !!this.terrain;
    if (lx === 0 && (cx > 0 || outer)) keys.push(chunkKey(cx - 1, cy, cz));
    if (lx === CHUNK - 1 && (cx < this.ncx - 1 || outer)) keys.push(chunkKey(cx + 1, cy, cz));
    if (ly === 0 && cy > 0) keys.push(chunkKey(cx, cy - 1, cz));
    if (ly === CHUNK - 1 && cy < this.ncy - 1) keys.push(chunkKey(cx, cy + 1, cz));
    if (lz === 0 && (cz > 0 || outer)) keys.push(chunkKey(cx, cy, cz - 1));
    if (lz === CHUNK - 1 && (cz < this.ncz - 1 || outer)) keys.push(chunkKey(cx, cy, cz + 1));
    return keys;
  }

  markAllDirty() {
    // elements are marked where they are carved (rooms), so this only queues block meshes
    for (let cz = 0; cz < this.ncz; cz++) for (let cy = 0; cy < this.ncy; cy++) for (let cx = 0; cx < this.ncx; cx++)
      this.dirty.add(chunkKey(cx, cy, cz));
  }

  /** Current HP of a block (its maximum if it has never been damaged). */
  hp(x: number, y: number, z: number): number {
    return this.damaged.get(this.damageKey(x, y, z)) ?? mat(this.get(x, y, z)).hp;
  }

  /** Copies a chunk plus a 1-voxel border from its neighbours, for meshing in a worker
   *  (`elem` copies the element layer instead of the blocks). */
  paddedChunk(cx: number, cy: number, cz: number, elem = false): Uint8Array {
    const P = CHUNK + 2;
    const out = new Uint8Array(P * P * P);
    const x0 = cx * CHUNK - 1, y0 = cy * CHUNK - 1, z0 = cz * CHUNK - 1;
    if (!elem) {
      for (let z = 0; z < P; z++) for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) {
        const wx = x0 + x, wy = y0 + y, wz = z0 + z;
        out[x + P * (y + P * z)] = this.inside(wx, wy, wz) ? this.data[this.idx(wx, wy, wz)] : this.get(wx, wy, wz);
      }
      return out;
    }
    // the element layer, copied a run at a time: each run lies in one stored block and inside the array (cells
    // outside the array come from the terrain's formula, one at a time)
    for (let z = 0; z < P; z++) for (let y = 0; y < P; y++) {
      const wy = y0 + y, wz = z0 + z, row = P * (y + P * z);
      let x = 0;
      while (x < P) {
        const wx = x0 + x;
        if (!this.inside(wx, wy, wz)) { out[row + x] = this.elemAt(wx, wy, wz); x++; continue; }
        const end = Math.min(P, x + (CHUNK - (wx % CHUNK)), x + (this.sx - wx));
        const b = this.elemBlocks[this.elemChunkId(wx, wy, wz)];
        if (b) { const l = this.elemLocal(wx, wy, wz); out.set(b.subarray(l, l + (end - x)), row + x); }
        x = end;
      }
    }
    return out;
  }
}

/** Lava and fire make light (the block mesher bakes a warm glow next to them). */
export const glows = (b: number) => b >> 6 === 2 || b >> 6 === 3;

export function chunkKey(cx: number, cy: number, cz: number) { return `${cx},${cy},${cz}`; }
export function parseChunkKey(k: string): [number, number, number] {
  const [a, b, c] = k.split(',').map(Number);
  return [a, b, c];
}

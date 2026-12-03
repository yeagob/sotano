// The world part of the run snapshot (RUN-SAVE §7): the carved floors and their fingerprints, the tree's stories, the
// dungeon array's play-write log and the mountains' exceptions. Capture reads a played world; restore writes the saved
// changes onto a world regenerated from the same inputs, after checking every floor's fingerprint (§9.3).
// No DOM, no three.js.

import { floorFingerprint } from '../world/floor';
import type { Mountains } from '../world/mountains';
import type { VoxelWorld } from '../world/world';
import { packVoxels, unpackVoxels, type WorldPart } from './run-snapshot';

export interface WorldSource {
  w: VoxelWorld;
  /** The floors carved, in carving order. */
  floors: readonly number[];
  /** The tree's stories grown, in growing order. */
  stories: readonly number[];
  terrain: Mountains | null;
}

/** The world part of a played run. Fingerprints are taken now, over the generated value of each cell (`generatedAt`),
 *  so the play since a floor's carve does not change them and the resume compares them after its own regeneration. */
export function captureWorld(s: WorldSource): WorldPart {
  return {
    floors: [...s.floors],
    fingerprints: s.floors.map(k => floorFingerprint(s.w, k)),
    stories: [...s.stories],
    voxels: packVoxels(s.w.loggedCells()),
    terrain: s.terrain ? s.terrain.exportEdits() : [],
  };
}

export type WorldRestore =
  | { ok: true; changed: [number, number, number][] }
  | { ok: false; reason: 'fingerprint' | 'voxels' | 'terrain' };

/** The floor whose regenerated fingerprint differs from the saved one, or null when every floor matches (§9.3). */
export function fingerprintMismatch(w: VoxelWorld, part: Pick<WorldPart, 'floors' | 'fingerprints'>): number | null {
  for (let i = 0; i < part.floors.length; i++) if (floorFingerprint(w, part.floors[i]) !== part.fingerprints[i] >>> 0) return part.floors[i];
  return null;
}

/**
 * Writes a saved world part onto a world regenerated from the same inputs, with the same floors and stories already
 * carved: checks the fingerprints, then applies the log and the mountains' exceptions. Returns the cells that changed
 * (the caller wakes the element simulation over them), or the reason the save must be discarded. Changes nothing when
 * it refuses.
 */
export function restoreWorld(w: VoxelWorld, part: WorldPart): WorldRestore {
  if (fingerprintMismatch(w, part) !== null) return { ok: false, reason: 'fingerprint' };
  const log = unpackVoxels(part.voxels);
  if (!log) return { ok: false, reason: 'voxels' };
  if (part.terrain.length && !w.terrain) return { ok: false, reason: 'terrain' };
  const changed: [number, number, number][] = [];
  for (const [i, m] of log) if (i < w.data.length && w.data[i] !== m) changed.push(w.coords(i));
  w.applyLog(log);
  if (w.terrain && part.terrain.length) w.terrain.importEdits(part.terrain);
  return { ok: true, changed };
}

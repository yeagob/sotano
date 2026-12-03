// The import plan of a save file (RUN-SAVE §11). Pure: it says what an import would do and writes nothing; the caller
// writes the merged record (adoptMeta/saveMeta), the photos and the run, and shows the toasts and the question.

import { GEN_VERSION } from '../core/seed';
import { META_VERSION, mergeMeta, parseMeta, type LoadedMeta, type MetaState } from '../game/meta';
import { MAX_PHOTOS, PHOTOS_VERSION, SLOT_ORDER, type Photo, type PhotoCache } from '../game/polaroid';
import { parsePhotos } from './meta-part';
import type { DecodeResult } from './file';
import { classifyStored, type RunHeader } from './run-store';
import { RUN_VERSION, runHeader } from './run-version';

/** What the local tab holds: the record it has, its album, and whether a run is saved here or under way past floor 0. */
export interface LocalSave {
  readonly meta: LoadedMeta;
  readonly photos: PhotoCache;
  readonly hasRun: boolean;
  readonly runUnderWay: boolean;
  /** The header of the run saved here, when there is one (the store's readHeader). A newer run is never written over. */
  readonly savedRun?: RunHeader | null;
}

/** `refused`: a newer meta version in the file, or a read-only record here. Nothing is merged then. */
export type ImportRefusal = 'newer' | 'readOnly';

/**
 * What happens to the run part: none in the file; replaces the saved run; set aside (the file's run is newer), discarded
 * (its versions are older or its header is not valid), or not applied because the saved run here is newer than this build.
 */
export type RunAction = 'none' | 'replace' | 'runNewer' | 'runDiscarded' | 'localRunNewer';

const BUILD = { runVersion: RUN_VERSION, genVersion: GEN_VERSION };

export type ImportPlan =
  | { readonly ok: false; readonly reason: ImportRefusal }
  | {
      readonly ok: true;
      readonly meta: MetaState;
      readonly photos: PhotoCache;
      readonly run: RunAction;
      /** True when a run replaces one here: the player is asked first (a run save exists, or a run is under way). */
      readonly needsQuestion: boolean;
    };

export type OkDecode = Extract<DecodeResult, { ok: true }>;

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/**
 * Plans an import. The meta parts merge by mergeMeta (only progress is added, never lowered); the Echo's place is the
 * file's only when the file's run is the one kept, otherwise the local one (RUN-SAVE §11); the photos are the union by
 * id, the newest MAX_PHOTOS kept; the run replaces the saved run when its versions are this build's and the saved run
 * here is not newer.
 */
export function planImport(file: OkDecode, local: LocalSave): ImportPlan {
  if (isObj(file.meta) && typeof file.meta.v === 'number' && file.meta.v > META_VERSION) return { ok: false, reason: 'newer' };
  if (local.meta.readOnly) return { ok: false, reason: 'readOnly' };

  const localMeta = parseMeta(local.meta);
  const fileMeta = parseMeta(file.meta);
  const run = runAction(file.run, local.savedRun);
  // mergeMeta takes the Echo's place from its second argument, so the order decides which place wins
  const meta = run === 'replace' ? mergeMeta(localMeta, fileMeta) : mergeMeta(fileMeta, localMeta);

  return {
    ok: true,
    meta,
    photos: mergePhotos(local.photos, parsePhotos(file.photos)),
    run,
    needsQuestion: run === 'replace' && (local.hasRun || local.runUnderWay),
  };
}

function runAction(run: unknown, savedRun: RunHeader | null | undefined): RunAction {
  if (run === undefined || run === null) return 'none';
  const header = runHeader(run);
  if (!header) return 'runDiscarded';
  const cls = classifyStored(header, BUILD);
  if (cls === 'readOnly') return 'runNewer';
  if (cls === 'discard') return 'runDiscarded';
  if (savedRun && classifyStored(savedRun, BUILD) === 'readOnly') return 'localRunNewer';
  return 'replace';
}

/**
 * The union of two albums by photo id (the local copy wins on an id both hold), the newest MAX_PHOTOS kept (newest =
 * the larger `at`). A photo keeps its slot on the board while no other kept photo has it; the local photos are placed
 * first, so an import never moves a photo the player already has.
 */
function mergePhotos(local: PhotoCache, file: PhotoCache): PhotoCache {
  const byId = new Map<string, Photo>();
  for (const p of [...local.photos, ...file.photos]) if (!byId.has(p.id)) byId.set(p.id, p);
  const localIds = new Set(local.photos.map(p => p.id));
  const newest = [...byId.values()].sort((a, b) => b.at - a.at).slice(0, MAX_PHOTOS);
  const placeFirst = [...newest.filter(p => localIds.has(p.id)), ...newest.filter(p => !localIds.has(p.id))];

  const taken = new Set<number>();
  const placed: Photo[] = [];
  for (const p of placeFirst) {
    const slot = taken.has(p.slot) ? SLOT_ORDER.find(s => !taken.has(s)) : p.slot;
    if (slot === undefined) continue; // unreachable: at most MAX_PHOTOS photos and as many slots
    taken.add(slot);
    placed.push({ ...p, slot });
  }
  placed.sort((a, b) => a.slot - b.slot);
  return { v: PHOTOS_VERSION, photos: placed };
}

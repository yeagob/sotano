// The run part of the save file (RUN-SAVE §8, issue #504): `{ runVersion, genVersion, snapshot }`. The two numbers come
// first so the import plan (transfer.ts, runHeader) judges the run without reading the snapshot; the snapshot is read
// whole by its own validator (run-snapshot-parse.ts). Pure: no DOM, no three.js. Never throws.

import { GEN_VERSION } from '../core/seed';
import type { RunSnapshot } from './run-snapshot';
import { migrateRun } from './run-migrate';
import { parseRunSnapshot } from './run-snapshot-parse';
import { classifyStored } from './run-store';
import { RUN_VERSION, runHeader } from './run-version';

/** The file's extension and MIME type. `.rootsave` is the owner's name for it (#186, #504); `.roots` is read too. */
export const SAVE_EXTENSION = '.rootsave';
export const SAVE_ACCEPT = '.rootsave,.roots,application/octet-stream';
export const SAVE_MIME = 'application/octet-stream';

export interface RunPart {
  runVersion: number;
  genVersion: number;
  snapshot: RunSnapshot;
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** The run part a file carries for a saved run. */
export function runPart(s: RunSnapshot): RunPart {
  // Exports can be copied to another device. Its history must never follow the file.
  if(s.egoJournal?.handle) s={...s,egoJournal:{summary:s.egoJournal.summary}};

  return { runVersion: s.header.runVersion, genVersion: s.header.genVersion, snapshot: s };
}

/** The snapshot of a file's run part, or null when it is not whole or its numbers disagree with its header. */
export function runFromPart(run: unknown): RunSnapshot | null {
  try {
    if (!isObj(run)) return null;
    const versions = runHeader(run), header = isObj(run.snapshot) ? runHeader(run.snapshot.header) : undefined;
    if (!versions || !header || header.runVersion !== versions.runVersion || header.genVersion !== versions.genVersion) return null;
    if (classifyStored(versions, { runVersion: RUN_VERSION, genVersion: GEN_VERSION }) === 'older') return migrateRun(run.snapshot);
    return parseRunSnapshot(run.snapshot);
  } catch {
    return null;
  }
}

/** `the-roots-save-YYYY-MM-DD.rootsave`, in the player's local date. */
export function saveFileName(at: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `the-roots-save-${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}${SAVE_EXTENSION}`;
}

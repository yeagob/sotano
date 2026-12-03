// The run part's layout version (RUN-SAVE §9.1). Bumped by hand when the snapshot's layout changes in a way an older
// reader would misread. The run snapshot (src/save/run-snapshot.ts, slice 4) defines the rest of the run part; this module
// reads only its two numbers, `{ runVersion, genVersion, ... }`, which every run part starts with (the full header is
// RunHeader in run-store.ts).

import type { RunVersions } from './run-store';

export const RUN_VERSION = 1;

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** The header of a run part, or undefined when the part is not an object or its versions are not whole numbers. Never throws. */
export function runHeader(run: unknown): RunVersions | undefined {
  if (!isObj(run)) return undefined;
  const { runVersion, genVersion } = run;
  if (typeof runVersion !== 'number' || !Number.isInteger(runVersion) || runVersion < 0) return undefined;
  if (typeof genVersion !== 'number' || !Number.isInteger(genVersion) || genVersion < 0) return undefined;
  return { runVersion, genVersion };
}

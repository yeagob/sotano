// The run snapshot's layout, validator and version rules (RUN-SAVE §6, §8, §9.2): a round trip through JSON keeps it;
// one bad field anywhere drops the whole run; an older version is discarded, a newer one is read-only.

import { describe, expect, it } from 'vitest';
import { GEN_VERSION } from '../src/core/seed';
import { classifyRun, encodeRunSnapshot, fromBase64, packVoxels, toBase64, unpackVoxels } from '../src/save/run-snapshot';
import { decodeRunSnapshot, parseRunSnapshot } from '../src/save/run-snapshot-parse';
import { RUN_VERSION } from '../src/save/run-version';
import { sampleSnapshot } from './helpers/run-snapshot';

/** Every leaf of a plain value, as a path of keys. */
function leaves(v: unknown, path: (string | number)[] = []): (string | number)[][] {
  if (Array.isArray(v)) return v.length ? v.flatMap((x, i) => leaves(x, [...path, i])) : [path];
  if (v && typeof v === 'object') {
    const keys = Object.keys(v);
    return keys.length ? keys.flatMap(k => leaves((v as Record<string, unknown>)[k], [...path, k])) : [path];
  }
  return [path];
}

function setAt(root: unknown, path: (string | number)[], value: unknown) {
  let o = root as Record<string | number, unknown>;
  for (const k of path.slice(0, -1)) o = o[k] as Record<string | number, unknown>;
  o[path[path.length - 1]] = value;
}

describe('the run snapshot (RUN-SAVE §6, §8)', () => {
  it('round-trips through JSON', () => {
    const s = sampleSnapshot();
    expect(decodeRunSnapshot(encodeRunSnapshot(s))).toEqual(s);
  });

  it('keeps the taperedTrunk choice local to new runs and rejects non-boolean choices', () => {
    const s = sampleSnapshot();
    expect(decodeRunSnapshot(encodeRunSnapshot(s))?.inputs).not.toHaveProperty('treeLayout');
    for (const value of [true, false]) {
      s.inputs.treeLayout = { taperedTrunk: value };
      expect(decodeRunSnapshot(encodeRunSnapshot(s))?.inputs.treeLayout).toEqual(s.inputs.treeLayout);
    }
    const invalid = JSON.parse(encodeRunSnapshot(s));
    invalid.inputs.treeLayout.taperedTrunk = 'true';
    expect(parseRunSnapshot(invalid)).toBeNull();
  });

  it('keeps the stagedStairs choice local to new runs and rejects non-boolean choices', () => {
    const s = sampleSnapshot();
    expect(decodeRunSnapshot(encodeRunSnapshot(s))?.inputs).not.toHaveProperty('treeLayout');
    for (const value of [true, false]) {
      s.inputs.treeLayout = { stagedStairs: value };
      expect(decodeRunSnapshot(encodeRunSnapshot(s))?.inputs.treeLayout).toEqual(s.inputs.treeLayout);
    }
    const invalid = JSON.parse(encodeRunSnapshot(s));
    invalid.inputs.treeLayout.stagedStairs = 'true';
    expect(parseRunSnapshot(invalid)).toBeNull();
  });

  it('drops the whole run when any one field is bad', () => {
    const base = sampleSnapshot();
    const paths = leaves(base).filter(p => p.length > 0);
    expect(paths.length).toBeGreaterThan(100);
    for (const path of paths) {
      const s = JSON.parse(encodeRunSnapshot(base));
      setAt(s, path, { bad: true });
      expect(parseRunSnapshot(s), path.join('.')).toBeNull();
    }
  });

  it('drops the run when a part is missing, the top is not an object, or the JSON is broken', () => {
    for (const part of Object.keys(sampleSnapshot())) {
      const s = JSON.parse(encodeRunSnapshot(sampleSnapshot()));
      delete s[part];
      expect(parseRunSnapshot(s), part).toBeNull();
    }
    expect(parseRunSnapshot(null)).toBeNull();
    expect(parseRunSnapshot([])).toBeNull();
    expect(decodeRunSnapshot('{"header":')).toBeNull();
  });

  it('refuses inconsistent world fields: fingerprints that do not pair with floors, a voxel log that does not decode', () => {
    const a = sampleSnapshot(); a.world.fingerprints.pop();
    expect(parseRunSnapshot(a)).toBeNull();
    const b = sampleSnapshot(); b.world.voxels = 'gA==';
    expect(parseRunSnapshot(b)).toBeNull();
    const c = sampleSnapshot(); c.world.floors = [0, 0, 1];
    expect(parseRunSnapshot(c)).toBeNull();
    const d = sampleSnapshot(); (d.random as Record<string, number[]>).drops = [1, 2, 3];
    expect(parseRunSnapshot(d)).toBeNull();
  });

  it('drops unknown fields', () => {
    const s = { ...sampleSnapshot(), unknownPart: 1 };
    expect(parseRunSnapshot(s)).toEqual(sampleSnapshot());
  });
});

describe('base64 and the voxel log', () => {
  it('round-trips bytes of every length', () => {
    for (let n = 0; n < 12; n++) {
      const bytes = Uint8Array.from({ length: n }, (_, i) => (i * 37 + n) & 255);
      expect(fromBase64(toBase64(bytes))).toEqual(bytes);
    }
    expect(toBase64(Uint8Array.from([77, 97, 110]))).toBe('TWFu');
    expect(fromBase64('TWE=')).toEqual(Uint8Array.from([77, 97]));
  });

  it('refuses text that is not base64', () => {
    expect(fromBase64('abc')).toBeNull();
    expect(fromBase64('ab!d')).toBeNull();
    expect(fromBase64('a=bc')).toBeNull();
  });

  it('carries the log inside the JSON', () => {
    const log: [number, number][] = [[0, 1], [1, 2], [70000, 255]];
    expect(unpackVoxels(packVoxels(log))).toEqual(log);
  });
});

describe('version rules (RUN-SAVE §9.2)', () => {
  const build = { runVersion: RUN_VERSION, genVersion: GEN_VERSION };
  const at = (runVersion: number, genVersion: number) => {
    const s = sampleSnapshot();
    s.header.runVersion = runVersion; s.header.genVersion = genVersion;
    return s;
  };

  it('the same versions resume', () => {
    expect(classifyRun(at(RUN_VERSION, GEN_VERSION), build)).toBe('resumable');
  });

  it('a lower run version or generator is discarded', () => {
    expect(classifyRun(at(RUN_VERSION - 1, GEN_VERSION), build)).toBe('discard');
    expect(classifyRun(at(RUN_VERSION, 49), build)).toBe('discard');
  });

  it('a higher run version or generator is read-only, even when the other number is lower', () => {
    expect(classifyRun(at(RUN_VERSION + 1, GEN_VERSION), build)).toBe('readOnly');
    expect(classifyRun(at(RUN_VERSION, GEN_VERSION + 1), build)).toBe('readOnly');
    expect(classifyRun(at(RUN_VERSION + 1, 49), build)).toBe('readOnly');
  });
});


it('round-trips an optional debug achievement restriction, and rejects malformed values', () => {
  const snapshot = { ...sampleSnapshot(), debugAchievementsOff: true };
  expect(decodeRunSnapshot(encodeRunSnapshot(snapshot))).toEqual(snapshot);
  expect(parseRunSnapshot({ ...snapshot, debugAchievementsOff: 'true' })).toBeNull();
});

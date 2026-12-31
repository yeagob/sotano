// The run snapshot's layout, validator and version rules (RUN-SAVE §6, §8, §9.2): a round trip through JSON keeps it;
// one bad field anywhere drops the whole run; an older version is discarded, a newer one is read-only.

import { describe, expect, it } from 'vitest';
import { MAT } from '../src/content/materials';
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

  it('keeps only a bounded optional Affirmation cooldown in run snapshots', () => {
    const s = sampleSnapshot();
    expect(decodeRunSnapshot(encodeRunSnapshot(s))?.player).not.toHaveProperty('affirmationCooldownMs');
    for (const ms of [1, 684, 1000]) {
      s.player.affirmationCooldownMs = ms;
      expect(decodeRunSnapshot(encodeRunSnapshot(s))?.player.affirmationCooldownMs).toBe(ms);
    }
    s.player.affirmationCooldownMs = 0;
    expect(decodeRunSnapshot(encodeRunSnapshot(s))?.player).not.toHaveProperty('affirmationCooldownMs');
    for (const ms of [-1, 1001, 0.5]) {
      s.player.affirmationCooldownMs = ms;
      expect(decodeRunSnapshot(encodeRunSnapshot(s))).toBeNull();
    }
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

  it('keeps the branch mobility lottery local to each run', () => {
    const s = sampleSnapshot();
    expect(decodeRunSnapshot(encodeRunSnapshot(s))?.inputs).not.toHaveProperty('branchMobilityOnly');
    expect(decodeRunSnapshot(encodeRunSnapshot(s))?.inputs).not.toHaveProperty('wallSlideBranchOnly');
    expect(decodeRunSnapshot(encodeRunSnapshot(s))?.inputs).not.toHaveProperty('finiteExterior');
    for (const value of [true, false]) {
      s.inputs.branchMobilityOnly = value;
      s.inputs.wallSlideBranchOnly = !value;
      s.inputs.finiteExterior = value;
      expect(decodeRunSnapshot(encodeRunSnapshot(s))?.inputs.finiteExterior).toBe(value);
      expect(decodeRunSnapshot(encodeRunSnapshot(s))?.inputs.wallSlideBranchOnly).toBe(!value);
      expect(decodeRunSnapshot(encodeRunSnapshot(s))?.inputs.branchMobilityOnly).toBe(value);
    }
    const invalid = JSON.parse(encodeRunSnapshot(s));
    invalid.inputs.branchMobilityOnly = 'true';
    expect(parseRunSnapshot(invalid)).toBeNull();
    invalid.inputs.branchMobilityOnly = true;
    invalid.inputs.wallSlideBranchOnly = 'true';
    expect(parseRunSnapshot(invalid)).toBeNull();
    invalid.inputs.wallSlideBranchOnly = true;
    invalid.inputs.finiteExterior = 'true';
    expect(parseRunSnapshot(invalid)).toBeNull();
  });

  it('keeps the Rapport tier lottery local to each run', () => {
    const s = sampleSnapshot();
    expect(decodeRunSnapshot(encodeRunSnapshot(s))?.inputs).not.toHaveProperty('rapportTierThree');
    for (const value of [true, false]) {
      s.inputs.rapportTierThree = value;
      expect(decodeRunSnapshot(encodeRunSnapshot(s))?.inputs.rapportTierThree).toBe(value);
    }
    const invalid = JSON.parse(encodeRunSnapshot(s));
    invalid.inputs.rapportTierThree = 'true';
    expect(parseRunSnapshot(invalid)).toBeNull();
  });

  it('keeps the Roots exit layout choice per run and rejects invalid flags', () => {
    const s = sampleSnapshot();
    expect(decodeRunSnapshot(encodeRunSnapshot(s))?.inputs).not.toHaveProperty('rootsExitAltarBehind');
    for (const value of [true, false]) {
      s.inputs.rootsExitAltarBehind = value;
      expect(decodeRunSnapshot(encodeRunSnapshot(s))?.inputs.rootsExitAltarBehind).toBe(value);
    }
    const invalid = JSON.parse(encodeRunSnapshot(s));
    invalid.inputs.rootsExitAltarBehind = 'true';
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

  it('keeps the peacefulStairs choice local to new runs and rejects non-boolean choices', () => {
    const s = sampleSnapshot();
    expect(decodeRunSnapshot(encodeRunSnapshot(s))?.inputs).not.toHaveProperty('treeLayout');
    for (const value of [true, false]) {
      s.inputs.treeLayout = { peacefulStairs: value };
      expect(decodeRunSnapshot(encodeRunSnapshot(s))?.inputs.treeLayout).toEqual(s.inputs.treeLayout);
    }
    const invalid = JSON.parse(encodeRunSnapshot(s));
    invalid.inputs.treeLayout.peacefulStairs = 'true';
    expect(parseRunSnapshot(invalid)).toBeNull();
  });

  it('keeps the parkourStairs choice local to new runs and rejects non-boolean choices', () => {
    const s = sampleSnapshot();
    expect(decodeRunSnapshot(encodeRunSnapshot(s))?.inputs).not.toHaveProperty('treeLayout');
    for (const value of [true, false]) {
      s.inputs.treeLayout = { parkourStairs: value };
      expect(decodeRunSnapshot(encodeRunSnapshot(s))?.inputs.treeLayout).toEqual(s.inputs.treeLayout);
    }
    const invalid = JSON.parse(encodeRunSnapshot(s));
    invalid.inputs.treeLayout.parkourStairs = 'true';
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

  it('a lower run version or generator is older', () => {
    expect(classifyRun(at(RUN_VERSION - 1, GEN_VERSION), build)).toBe('older');
    expect(classifyRun(at(RUN_VERSION, 49), build)).toBe('older');
  });

  it('every older generation is carried into the current one, never replayed (#944, #1283)', () => {
    for (const old of [50, 62, 63, 64]) expect(classifyRun(at(RUN_VERSION, old), { runVersion: RUN_VERSION, genVersion: 65 })).toBe('older');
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

it('writes legacy-safe crate IDs but restores only the valid tagged copy positions', () => {
  const s = sampleSnapshot(), copy = MAT.affirmedcrate, original = MAT.crate;
  s.world.voxels = packVoxels([[5, copy], [6, original], [7, MAT.stone]]);
  s.world.terrain = [{ chunk: [1, 2, 3], li: 4, m: copy, kind: 1 }];
  s.player.hand = [original, copy];
  s.things.pickups = [{ type: 'carried', x: 1, y: 2, z: 3, room: 0, item: null, carried: copy, heart: 'red' }];
  s.things.labs = [{ at: 9, bulb: [copy], brews: 0 }];
  s.ego = { version: 1, phase: 'cave', edits: [[1, 2, 3, copy]] };
  const wire = JSON.parse(encodeRunSnapshot(s));
  expect(wire.copiedCrates.addresses).toEqual(['ego:1,2,3', 'hand:1', 'lab:9:0', 'pickup:0:0:1,2,3', 'terrain:1,2,3:4', 'voxel:5']);
  expect(unpackVoxels(wire.world.voxels)).toEqual([[5, original], [6, original], [7, MAT.stone]]);
  expect([wire.world.terrain[0].m, wire.player.hand[1], wire.things.pickups[0].carried, wire.things.labs[0].bulb[0], wire.ego.edits[0][3]])
    .toEqual(Array(5).fill(original));
  wire.copiedCrates.addresses.push('voxel:7', 'hand:99', 'pickup:0:0:4,5,6', 'voxel:5');
  const restored = parseRunSnapshot(wire)!;
  expect(unpackVoxels(restored.world.voxels)).toEqual([[5, copy], [6, original], [7, MAT.stone]]);
  expect([restored.world.terrain[0].m, restored.player.hand[1], restored.things.pickups[0].carried, restored.things.labs[0].bulb[0], restored.ego?.edits?.[0][3]])
    .toEqual(Array(5).fill(copy));
  wire.copiedCrates.version = 2;
  expect(parseRunSnapshot(wire)?.player.hand).toEqual([original, original]);
});

it('preserves the one-roll marker across floor pickups, food/flasks and carried parts', () => {
  const s=sampleSnapshot();
  s.things.pickups.push({type:'key',x:1,y:2,z:3,room:0,item:null,carried:null,heart:'red',unexpectedSpent:true});
  s.player.hand=[{part:'doubt.heart',unexpectedSpent:true},{potion:'meal-small',unexpectedSpent:true}];
  expect(decodeRunSnapshot(encodeRunSnapshot(s))).toEqual(s);
  const malformed=JSON.parse(encodeRunSnapshot(s));
  malformed.player.hand[0].unexpectedSpent='yes';
  expect(parseRunSnapshot(malformed)).toBeNull();
});

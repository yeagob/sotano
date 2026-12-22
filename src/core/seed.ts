// Run seeds as short, shareable codes (docs/architecture/RNG.md §3).
//
// A code is 8 characters from a 32-letter alphabet without look-alikes (no I, O, 0, 1), shown
// as "ABCD EFGH". It carries exactly the 32-bit root seed plus an 8-bit checksum (Isaac-style):
// every code maps to exactly one run and every run to exactly one code, and a typo is rejected
// instead of silently starting a different run. New runs get a root from the browser's crypto
// RNG: the only place true randomness enters the game. Everything else derives from the root.

export const SEED_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const SEED_LENGTH = 8;

/**
 * Bumped by hand at releases when generation changes enough that old codes produce different
 * runs. It is shown next to the code ("ABCD EFGH · v1"); it is not mixed into the root.
 */
export const WEST_SEA_GENERATION = 53;
/** Same west-sea layout, with native kitchens and laboratories in the outer landmarks. */
export const OUTER_STATIONS_GENERATION = 54;
export const TREE_LABS_GENERATION = 55;
/** Harbour approach and deeper submerged tunnel, first built together in generation 56. */
export const PORT_DEEP_DIVE_GENERATION = 56;
export const CLOUD_SANCTUARIES_GENERATION = 57;
/** Top-tree alembic: generation 58 (issue #379). */
export const TOP_ALEMBIC_GENERATION = 58;
/** Central temple and updraft: generation 59. */
export const CENTRAL_TEMPLE_GENERATION = 59;
/** Same G59 world, but new runs no longer draw Lucid Dream from random practice pools. */
export const SUN_GIFT_GENERATION = 60;
/** One extra alembic or kitchen, rolled per floor, after the guaranteed stations (issue #853): generation 61.
 *  Older generations build none, so their worlds stay the same. */
export const EXTRA_STATIONS_GENERATION = 61;
/** Ledge Grab and Yielding to the Wall join the treasure rooms' draw (issue #891): generation 62. The
 *  same G61 world; older generations keep them out of every draw, so their reservations stay the same. */
export const WALL_PRACTICES_GENERATION = 62;
export const SAFE_WOOD_GENERATION = 63;
/** The deep circles' pacing (issue #488): quiet rooms that break long runs of fights on floors 8 and 9, and a Listener
 *  on every random floor: generation 64, the current one (the owner's ruling). It changes floors 6 to 9 for every seed,
 *  so generation 63 runs are no longer replayed: they become unsupported and wait behind the replace question. */
export const QUIET_DEEP_GENERATION = 64;
export const GEN_VERSION = QUIET_DEEP_GENERATION;

/** Does this generation pace the deep circles with quiet rooms and Listeners (issue #488)? */
export function usesQuietDeep(version: number): boolean {
  return version >= QUIET_DEEP_GENERATION;
}

/** Does this generation roll the extra stations? */
export function usesExtraStations(version: number): boolean {
  return version >= EXTRA_STATIONS_GENERATION;
}

/** The approach, skiff, deeper dive, reef and sunset are one audited coastal layout family. */
export function usesHarbourUpgrade(version: number): boolean {
  return version === PORT_DEEP_DIVE_GENERATION || version === CLOUD_SANCTUARIES_GENERATION || version === TOP_ALEMBIC_GENERATION || version === CENTRAL_TEMPLE_GENERATION || version === SUN_GIFT_GENERATION || version === EXTRA_STATIONS_GENERATION || version === WALL_PRACTICES_GENERATION || version === SAFE_WOOD_GENERATION || version === QUIET_DEEP_GENERATION;
}

/** The cloud sanctuaries and their gifts and checkpoints: generation 57, and 58 which keeps them (issue #379). */
export function usesCloudSanctuaries(version: number): boolean {
  return version === CLOUD_SANCTUARIES_GENERATION || version === TOP_ALEMBIC_GENERATION || version === CENTRAL_TEMPLE_GENERATION || version === SUN_GIFT_GENERATION || version === EXTRA_STATIONS_GENERATION || version === WALL_PRACTICES_GENERATION || version === SAFE_WOOD_GENERATION || version === QUIET_DEEP_GENERATION;
}

/** Explicit map family: do not infer geography from an unrecognized later version. */
export function usesWestSea(version: number): boolean {
  return version === WEST_SEA_GENERATION || version === OUTER_STATIONS_GENERATION || version === TREE_LABS_GENERATION || version === PORT_DEEP_DIVE_GENERATION || version === CLOUD_SANCTUARIES_GENERATION || version === TOP_ALEMBIC_GENERATION || version === CENTRAL_TEMPLE_GENERATION || version === SUN_GIFT_GENERATION || version === EXTRA_STATIONS_GENERATION || version === WALL_PRACTICES_GENERATION || version === SAFE_WOOD_GENERATION || version === QUIET_DEEP_GENERATION;
}
const REPLAYABLE: Readonly<Record<number, readonly number[]>> = {
  [QUIET_DEEP_GENERATION]: [50, 51, 52, WEST_SEA_GENERATION, OUTER_STATIONS_GENERATION, TREE_LABS_GENERATION, PORT_DEEP_DIVE_GENERATION, TOP_ALEMBIC_GENERATION, CENTRAL_TEMPLE_GENERATION, SUN_GIFT_GENERATION, EXTRA_STATIONS_GENERATION, WALL_PRACTICES_GENERATION],
  [SAFE_WOOD_GENERATION]: [50, 51, 52, WEST_SEA_GENERATION, OUTER_STATIONS_GENERATION, TREE_LABS_GENERATION, PORT_DEEP_DIVE_GENERATION, TOP_ALEMBIC_GENERATION, CENTRAL_TEMPLE_GENERATION, SUN_GIFT_GENERATION, EXTRA_STATIONS_GENERATION, WALL_PRACTICES_GENERATION],
  [WALL_PRACTICES_GENERATION]: [50, 51, 52, WEST_SEA_GENERATION, OUTER_STATIONS_GENERATION, TREE_LABS_GENERATION, PORT_DEEP_DIVE_GENERATION, TOP_ALEMBIC_GENERATION, CENTRAL_TEMPLE_GENERATION, SUN_GIFT_GENERATION, EXTRA_STATIONS_GENERATION],
  [EXTRA_STATIONS_GENERATION]: [50, 51, 52, WEST_SEA_GENERATION, OUTER_STATIONS_GENERATION, TREE_LABS_GENERATION, PORT_DEEP_DIVE_GENERATION, TOP_ALEMBIC_GENERATION, CENTRAL_TEMPLE_GENERATION, SUN_GIFT_GENERATION],
  [SUN_GIFT_GENERATION]: [50, 51, 52, WEST_SEA_GENERATION, OUTER_STATIONS_GENERATION, TREE_LABS_GENERATION, PORT_DEEP_DIVE_GENERATION, TOP_ALEMBIC_GENERATION, CENTRAL_TEMPLE_GENERATION],
  [CENTRAL_TEMPLE_GENERATION]: [50, 51, 52, WEST_SEA_GENERATION, OUTER_STATIONS_GENERATION, TREE_LABS_GENERATION, PORT_DEEP_DIVE_GENERATION, TOP_ALEMBIC_GENERATION],
  [TOP_ALEMBIC_GENERATION]: [50, 51, 52, WEST_SEA_GENERATION, OUTER_STATIONS_GENERATION, TREE_LABS_GENERATION, PORT_DEEP_DIVE_GENERATION],
  [CLOUD_SANCTUARIES_GENERATION]: [50, 51, 52, WEST_SEA_GENERATION, OUTER_STATIONS_GENERATION, TREE_LABS_GENERATION, PORT_DEEP_DIVE_GENERATION],
  51: [50], 52: [50, 51], [WEST_SEA_GENERATION]: [50, 51, 52],
  [OUTER_STATIONS_GENERATION]: [50, 51, 52, WEST_SEA_GENERATION],
  [TREE_LABS_GENERATION]: [50, 51, 52, WEST_SEA_GENERATION, OUTER_STATIONS_GENERATION],
  [PORT_DEEP_DIVE_GENERATION]: [50, 51, 52, WEST_SEA_GENERATION, OUTER_STATIONS_GENERATION, TREE_LABS_GENERATION],
};
/** Only explicitly audited generators are replayable; this is not a sliding window. */
export function canReplayGeneration(saved: number, build = GEN_VERSION): boolean {
  return saved === build || REPLAYABLE[build]?.includes(saved) === true;
}
/** Only an explicitly versioned valid seed link may start an old generator. */
export function sharedGeneration(seed: string | null, v: string | null): number {
  const requested = v === '50' || v === '51' || v === '52' || v === '53' || v === '54' || v === '55' || v === '56' || v === '57' || v === '58' || v === '59' || v === '60' || v === '61' || v === '62' || v === '63' || v === '64' ? Number(v) : GEN_VERSION;
  return seed !== null && decodeSeed(seed) !== null && canReplayGeneration(requested) ? requested : GEN_VERSION;
}

/** A fresh random 32-bit root (crypto when available). */
export function randomRoot(): number {
  const buf = new Uint32Array(1);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(buf);
  else buf[0] = (Date.now() * 2654435761) >>> 0; // non-browser fallback (tests, tools) only
  return buf[0] >>> 0;
}

function checksum(root: number): number {
  return mix32(root ^ 0x5eed5eed) & 0xff;
}

/** 32-bit root → "ABCDEFGH": the 40-bit number checksum·2³² + root, in base 32 (exact in a double). */
export function encodeSeed(root: number): string {
  let v = checksum(root >>> 0) * 2 ** 32 + (root >>> 0);
  let out = '';
  for (let i = 0; i < SEED_LENGTH; i++) { out = SEED_ALPHABET[v % 32] + out; v = Math.floor(v / 32); }
  return out;
}

/** "abcd-efgh" / "ABCD EFGH" → its root, or null if it isn't a valid code (length, letter or checksum). */
export function decodeSeed(input: string): number | null {
  const s = input.toUpperCase().replace(/[\s\-_]/g, '');
  if (s.length !== SEED_LENGTH) return null;
  let v = 0;
  for (const ch of s) {
    const d = SEED_ALPHABET.indexOf(ch);
    if (d < 0) return null;
    v = v * 32 + d;
  }
  const root = v % 2 ** 32, ck = Math.floor(v / 2 ** 32);
  return checksum(root) === ck ? root : null;
}

/** "ABCDEFGH" → "ABCD EFGH". */
export function formatSeed(code: string): string {
  return `${code.slice(0, 4)} ${code.slice(4)}`;
}

/** Murmur3 finaliser: a cheap, well-distributed 32-bit mix. */
export function mix32(h: number): number {
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

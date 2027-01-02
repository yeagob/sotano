import type { CubeCharge } from '../physics/rapport-charge';
import { MAT } from '../content/materials';
// The run snapshot (docs/design/not-built/progression/RUN-SAVE.md §6): what a calm moment of a run holds that the seed
// and the generation inputs cannot rebuild. Pure: no DOM, no three.js. Every field is plain JSON; the voxel log rides
// inside it as base64 (§8). The validator is in run-snapshot-parse.ts; the version rules (§9.2) are here.

import type { RuntimeStream } from '../core/rng';
import type { TreeLayout } from '../world/tree';
import { classifyStored, type RunClass, type RunHeader } from './run-store';
import { decodeVoxelLog, encodeVoxelLog, type VoxelLogEntry } from './voxel-log';

/** What `newRun` was handed (RUN-SAVE §6.1): read from the save record at the run's start, so the resume regenerates
 *  from these, never from the record as it is now. */
export interface GenInputs {
  /** Runs without a layout keep their original tree, including all future storeys. */
  treeLayout?: TreeLayout;
  /** Whether the Sun had been reached before this run started. Absent on legacy saves. */
  lucidUnlocked?: boolean;
  /** The 32-bit root. */
  seed: number;
  /** The run's mastery level and the global difficulty it set. */
  mastery: number;
  difficulty: number;
  /** The Roots' reward curve the run was carved with. Missing means 1; 2 predates the starter package in 3. */
  rootsCurve?: number;
  /** New runs reserve Ledge Grab and Wall Jump for their own branches. Missing retains the previous lottery. */
  branchMobilityOnly?: boolean;
  /** New runs reserve Defy Gravity for its fixed branch. Missing retains the previous G65 lottery. */
  wallSlideBranchOnly?: boolean;
  /** New runs have a finite exterior; missing preserves the original endless landscape of earlier G65 saves. */
  finiteExterior?: boolean;
  /** New runs draw Rapport at tier three; missing retains the original tier two lottery. */
  rapportTierThree?: boolean;
  /** New runs have a centred 3×3 Roots shaft and the pedestal behind it. Absent on earlier saves. */
  rootsExitAltarBehind?: boolean;
  rootsHome?: boolean;
  rootsOnboarding?: boolean;
  /** The Roots' page the run started on (it decides floor 0's layout). */
  rootsPage: number;
  /** The Echo's floor and what it kept, as read at the start; null when no Echo waited. */
  echoFloor: number | null;
  echoKept: EchoKeptPlain | null;
  /** The staircase was carved at the start (the staircase unlock). */
  staircase: boolean;
  /** Which ascent the staircase carves (issue #900, src/world/staircase.ts): `heart`, the well under the giant tree's
   *  centre, for every run started since; absent (or `corner`) in a run saved before, which resumes with the corner well
   *  and its walkway, the world it was saved in. */
  ascent?: 'corner' | 'heart';
}

export type EchoKeptPlain = { kind: 'bomb' | 'key'; count: number } | { kind: 'practice'; item: string; pool?: string[] };

/** One mountains exception as `Mountains.exportEdits` writes it. */
export interface TerrainEditPlain { chunk: [number, number, number]; li: number; m: number; kind: number }

export interface WorldPart {
  /** The floors carved, in carving order, and each one's fingerprint after the whole regeneration (§9.3). */
  floors: number[];
  fingerprints: number[];
  /** The tree's stories grown, in growing order. */
  stories: number[];
  /** The play-write log (voxel-log.ts), base64. */
  voxels: string;
  terrain: TerrainEditPlain[];
}

export interface RoomFlags {
  id: number; cleared: boolean; started: boolean;
  /** This room spent its single practice-triggered revisit, even if the reroll gave no reward. */
  revisited?: true;
}
export interface ChallengeFlags { room: number; entries: number; done: boolean }
/** `rewarded`: the floor's reward was given this run (issue #537). Optional in a save: a save without it reads as `defeated`. */
export interface BossFlags { lift?: boolean; floor: number; spawned: boolean; defeated: boolean; open: boolean; asked: boolean; warned: boolean; rewarded: boolean; allyThisRun?: boolean }

export interface RoomsPart {
  liftSpent?: number;
  /** Every room entered this run (global ids). */
  visited: number[];
  /** The floors whose rooms, doors and pickups were laid, in activation order. */
  activated: number[];
  rooms: RoomFlags[];
  challenges: ChallengeFlags[];
  bosses: BossFlags[];
  room: number;
  depth: number;
  maxDepth: number;
}

/** A thing the player carries: a block's material, a part by id, or a flask. */
export type CarriedPlain = number | { part: string; unexpectedSpent?: true } | { potion: string; iced?: true; extraSeconds?: number; echo?: string; sips?: number; unexpectedSpent?: true };

export interface SavedPickup {
  hailed?: true;
  unexpectedSpent?: true;
  outerRewardId?: string;
  type: string;
  x: number; y: number; z: number;
  room: number;
  item: string | null;
  carried: CarriedPlain | null;
  heart: string;
}

export interface ThingsPart {
  /** Each chest of the activated floors, in creation order. */
  chests: { opened: boolean; refused: boolean }[];
  /** Sparse durable state for the surface chests; absent in legacy worlds or if none have been opened. */
  openedOuterChests?: string[];
  /** Each door of the activated floors, in creation order. */
  doors: { locked: boolean; broken: boolean }[];
  pickups: SavedPickup[];
  respawn: { x: number; y: number; z: number } | null;
  labs: { at: number; bulb: CarriedPlain[]; brews: number }[];
  kitchens: { at: number; cooks: number }[];
}

export interface SavedProjection {
  /** Its actor id in the saved run: maps keyed by a projection's id are saved under it and remapped on resume. */
  id: number;
  def: string;
  tier: string;
  faction: string;
  room: number;
  x: number; y: number; z: number;
  yaw: number;
  hp: number; maxHp: number;
  scale: number;
  tags: string[];
  joined?: number;
  /** Optional, assigned on conversion. Older runs do not retroactively grant room credit. */
  allyGifts?: import('../game/ally-gifts').AllyGiftMemory;
}

export interface ProjectionsPart {
  /** Next unused ally gift random identity, independent of regenerated actor ids. */
  nextAllyGiftSlot?: number;
  list: SavedProjection[];
  spawnSeq: [number, number][];
  projectionTier: [number, string][];
  /** Maps keyed by a projection's id (presences' replies, the Gardener's gifts), under the saved ids. */
  byId: Record<string, [number, number[]][]>;
  allies: Record<string, string[]>;
}

export interface PlayerPart {
  x: number; y: number; z: number;
  yaw: number; pitch: number;
  hp: number;
  layers: { kind: string; hp: number }[];
  starT: number;
  /** The blood heart's provisional container: seconds charged so far (#498). */
  blood: { t: number } | null;
  breath: number;
  keys: number; bombs: number;
  hand: CarriedPlain[];
  /** Optional slot-aligned Sintonía charges; old saves have ordinary uncharged blocks. */
  handCharges?: CubeCharge[];
  handChargeVersion?: 2;
  activeSlot: number;
  polarity: 'positive' | 'negative';
  berserk: boolean;
  statuses: [string, number][];
  affirmationCooldownMs?: number;
  potions: { potion: string; rooms: number; locks: number; echo?: string; seconds?: number; totalSeconds?: number }[];
}

export interface PracticesPart {
  /** `Inventory.serialize()`: ids, or `{ id, stacks }`, in order. */
  items: (string | { id: string; stacks: number })[];
  /** Practice memory (RUN-SAVE open question 5, default yes): owner id → its numbers. */
  memory: Record<string, Record<string, number>>;
  /** The item pools' play state (items.ts `ItemPools.exportState`). */
  pools: { taken: string[]; reserved: [string, string][]; reservedIds: string[] };
}

/** The story of the run (RUN-SAVE §6.2): run-scoped flags, counters and lists, by name. */
export interface StoryPart {
  flags: Record<string, boolean>;
  counters: Record<string, number>;
  lists: Record<string, string[]>;
  numbers: Record<string, number[]>;
}

export type Words = [number, number, number, number];

/** The rest of the run's state (RUN-SAVE §6.2): logs and memories with their own small layouts. */
export interface ExtraPart {
  /** Optional stable habitat member state; absent in saves before #775. */
  habitatMemory?: { key: string; scale: number; tags: string[] }[];
  /** Stable exterior reward claims, not transient runtime actor IDs. */
  exteriorPartClaims?: string[];
  /** Spent v52 reef slots, never an ambient ray entity or its transient motion. */
  harbourSpent?: number[];
  homeMeetings?: import('../game/home-meetings').HomeRecord;
  /** Optional, durable mountain territory outcomes without positions, actor IDs or active attacks. */
  mountainWildlife?: import('../game/mountain-wildlife').MountainMemory;
  /** Optional, only the ice temple's world-generation path owns these guardians. */
  iceGuards?: import('../entities/ice-giants').GiantSave[];
  /** Active roster's size, including posts the player has not entered render range of. */
  iceSquadCount?: number;
  /** Up to eight surviving, ray-placed ice voxels; actual terrain is restored separately. */
  iceBeamBlocks?: [number, number, number][];
  /** The minimap's dug cells: each column's key and its rows. */
  tunnels: [number, number[]][];
  /** The projections released, per floor: their defs and tiers (the Mender's integration). */
  releases: [number, string[], string[]][];
  /** The Elder's reading in progress: its page, block, whether it was left, and the Elder's saved actor id. */
  elder: { page: string; at: number; left: boolean; enemyId: number } | null;
  /** Each walking Wanderer's lap: its saved actor id, whether the lap runs, its last cell and the cells walked. */
  wanderLaps: [number, boolean, number, number][];
  /** A summon's saved actor id → its summoner's. */
  summoner: [number, number][];
  /** A live projection's saved actor id → its omen's spawn count (the seed path of its parts). */
  projectionSeq: [number, number][];
  /** The worm, calm (hidden, gone or dead), and its own stream's words; null when the run has no worm. */
  worm: { sanctuary?: boolean; returnRemaining?: number; warmthVersion?: 1; state: string; warmth: number; tamed: boolean; rodeTame: boolean; rewarded: boolean; walked: number; appearances: number; windows: number[]; rng: Words } | null;
  /** The rite's Kundalini pickup: its index in things.pickups, or -1. */
  serpent: number;
  /** The Sanctuary sittings' draws of each Roots chest: the chest's key and its fork's words. */
  rootsGuards: [string, Words][];
  /** lavaWalk: the seconds spent standing in lava. */
  lavaSpent: number;
  /** Stat modifiers play added (the blood slot, the Trickster's price, the toll), as StatSheet holds them. */
  sources: { stat: string; layer: string; value: number; source: string }[];
  /** The Roots' book of this run: the rooms entered (they decide whether the page advances at the end), the shown page,
   *  the lap in progress and the page each room shows. Null in a run with no Roots. */
  book: { visited: string[]; shown: number; last: string | null; steps: number; painted: [string, number][]; here: string | null; ended: boolean; guideVersion?: 1 | 2; guidePages?: number } | null;
}

export interface EgoCheckpoint {
  version: 1;
  phase: 'collapse' | 'cave' | 'dialogue' | 'sun';
  position?: [number, number, number];
  listening?: [number,number,number];
  contact?: [number, number, number];
  steps?: number;
  script?: import('../ego/dialogue/protocol').EgoScript;
  cursor?: { version: 1; next: number; previous: 0 | 1 | null };
  roster?: { version: 1; slots: Record<string, 'dead' | {x:number;y:number;z:number;hp:number}> };
  edits?: import('../ego/cave-world').EgoCaveEdits;
}

export type Wake = 'card' | 'quiet';

export interface RunSnapshot {
  wake?: Wake;
  /** The plain header the store keeps beside the bytes (RUN-SAVE §5), defined in run-store.ts. */
  header: RunHeader;
  /** Whether debug commands disabled new achievements for this run (older snapshots omit it). */
  debugAchievementsOff?: boolean;
  ego?: EgoCheckpoint;
  /** A bounded current-run recap; the optional history handle is local-only. */
  egoJournal?: { summary: import('../ego/dialogue/journal').EgoJournalSummary; handle?: import('../ego/dialogue/journal').EgoJournalHandle };
  inputs: GenInputs;
  world: WorldPart;
  rooms: RoomsPart;
  things: ThingsPart;
  projections: ProjectionsPart;
  player: PlayerPart;
  practices: PracticesPart;
  story: StoryPart;
  extra: ExtraPart;
  /** The four words of each runtime stream (rng.ts), by name. */
  random: Record<RuntimeStream, [number, number, number, number]>;
}

/** What `Game.resume` answers: the run is back, or the reason the save is discarded (an older or newer version, an id
 *  this build does not know, a floor whose regeneration differs, a log that does not decode). */
export type ResumeResult =
  | { ok: true }
  | { ok: false; reason: 'older' | 'newer' | 'invalid' | 'fingerprint' | 'voxels' | 'terrain'; detail?: string };

/** RUN-SAVE §9.2 for a parsed snapshot: newer in either number is read-only, older is discarded, equal is resumable. */
export function classifyRun(snapshot: Pick<RunSnapshot, 'header'>, build: { runVersion: number; genVersion: number }): RunClass {
  const h = snapshot.header;
  return classifyStored({ ...h }, build);
}

// ───────────────────────── base64 and the voxel log ─────────────────────────

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const B64_INDEX = new Map([...B64].map((c, i) => [c, i]));

/** Bytes to standard base64 (with padding). Pure, so it runs the same in the browser and in Node. */
export function toBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i], b = bytes[i + 1], c = bytes[i + 2];
    out += B64[a >> 2] + B64[((a & 3) << 4) | ((b ?? 0) >> 4)]
      + (b === undefined ? '=' : B64[((b & 15) << 2) | ((c ?? 0) >> 6)])
      + (c === undefined ? '=' : B64[c & 63]);
  }
  return out;
}

/** Standard base64 to bytes, or null when the text is not base64 (length, letter or padding). */
export function fromBase64(text: string): Uint8Array | null {
  if (text.length % 4 !== 0) return null;
  const pad = text.endsWith('==') ? 2 : text.endsWith('=') ? 1 : 0;
  const out = new Uint8Array(text.length / 4 * 3 - pad);
  let o = 0;
  for (let i = 0; i < text.length; i += 4) {
    const q = [0, 1, 2, 3].map(j => {
      const ch = text[i + j];
      if (ch === '=' && i + 4 === text.length && j >= 4 - pad) return 0;
      return B64_INDEX.get(ch) ?? -1;
    });
    if (q.some(v => v < 0)) return null;
    const n = (q[0] << 18) | (q[1] << 12) | (q[2] << 6) | q[3];
    if (o < out.length) out[o++] = (n >> 16) & 255;
    if (o < out.length) out[o++] = (n >> 8) & 255;
    if (o < out.length) out[o++] = n & 255;
  }
  return out;
}

/** The world's log as the snapshot carries it. */
export function packVoxels(entries: readonly VoxelLogEntry[]): string {
  return toBase64(encodeVoxelLog(entries));
}

/** The snapshot's log back to entries, or null when it is not one. */
export function unpackVoxels(text: string): VoxelLogEntry[] | null {
  const bytes = fromBase64(text);
  return bytes ? decodeVoxelLog(bytes) : null;
}

// ───────────────────────── JSON ─────────────────────────

/** Rewrite only persisted material fields. Falling debris is transient; held, placed and mended crates
 * use these fields. Keep stable world addresses and unambiguous per-snapshot inventory positions. */
function mapCrateMaterials(s: RunSnapshot, map: (m: number, address: string) => number): RunSnapshot {
  const carried = (m: CarriedPlain, address: string): CarriedPlain => typeof m === 'number' ? map(m, address) : m;
  const log = unpackVoxels(s.world.voxels);
  let changed = false;
  const voxels = log?.map(([i, m]) => {
    const next = map(m, `voxel:${i}`);
    changed ||= m !== next;
    return [i, next] as const;
  });
  const edits = s.ego?.edits?.map(([x, y, z, m]) => [x, y, z, map(m, `ego:${x},${y},${z}`)] as const);
  return {
    ...s,
    world: {
      ...s.world,
      voxels: changed && voxels ? packVoxels(voxels) : s.world.voxels,
      terrain: s.world.terrain.map(e => ({ ...e, m: map(e.m, `terrain:${e.chunk.join(',')}:${e.li}`) })),
    },
    player: { ...s.player, hand: s.player.hand.map((m, i) => carried(m, `hand:${i}`)) },
    things: {
      ...s.things,
      pickups: s.things.pickups.map((p, i) => p.carried === null ? p : {
        ...p, carried: carried(p.carried, `pickup:${i}:${p.room}:${p.x},${p.y},${p.z}`),
      }),
      labs: s.things.labs.map(l => ({ ...l, bulb: l.bulb.map((m, i) => carried(m, `lab:${l.at}:${i}`)) })),
    },
    ...(s.ego && edits ? { ego: { ...s.ego, edits } } : {}),
  };
}

/** Keep all old material fields on ID 6 so the published reader can still load a new save.
 * The optional sidecar identifies the normalized records without changing the existing save version. */
export function encodeRunSnapshot(s: RunSnapshot): string {
  const addresses = new Set<string>();
  const compatible = mapCrateMaterials(s, (m, address) => {
    if (m !== MAT.affirmedcrate) return m;
    addresses.add(address);
    return MAT.crate;
  });
  return JSON.stringify(addresses.size ? {
    ...compatible, copiedCrates: { version: 1, addresses: [...addresses].sort() },
  } : compatible);
}

/** Restore only explicitly tagged ordinary crates. Ignore unknown versions, malformed or stale addresses. */
export function restoreSavedCrateCopies(s: RunSnapshot, raw: unknown): RunSnapshot {
  if (!raw || typeof raw !== 'object') return s;
  const { version, addresses } = raw as { version?: unknown; addresses?: unknown };
  if (version !== 1 || !Array.isArray(addresses) || addresses.some(a => typeof a !== 'string')) return s;
  const tagged = new Set<string>(addresses);
  if (!tagged.size) return s;
  return mapCrateMaterials(s, (m, address) => m === MAT.crate && tagged.has(address) ? MAT.affirmedcrate : m);
}

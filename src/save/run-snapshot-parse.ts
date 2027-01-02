import { homeGardenAsks } from '../content/presences/homes';
import { CHILD_BUILD_BLOCKS } from '../game/build-count';
import { HOME_IDS, type HomeRecord } from '../game/home-meetings';
import { OUTER_LANDMARK_KEYS } from '../world/outer-landmark';
import { decodeSavedCharge, RAPPORT_HAND_CHARGE_VERSION, type CubeCharge } from '../physics/rapport-charge';
import { validateEgoCaveEdits } from '../ego/cave-world';
import { cleanEgoJournalSummary, decodeEgoJournalHandle } from '../ego/dialogue/journal';
import { decodeEgoScript } from '../ego/dialogue/protocol';
import { RAY_SLOTS } from '../game/marine-habitats';
// The run snapshot's validator (RUN-SAVE §8): all or nothing. A run with one bad field cannot be resumed safely, so
// one bad field drops the whole run (null). Pure: no DOM, no three.js. Never throws.

import { isOuterAnchorId } from '../world/outer-landmark';
import { isWardenLeg, isWardenRank, isWardenSquadSize, WARDEN_BEAM_ICE_LIMIT, WARDEN_LEG_COUNT, wardenCellCount, wardenLegSnapshotCap, wardenVoxelHardness } from '../entities/ice-giants';
import { MOUNTAIN_SLOT_COUNT } from '../game/mountain-wildlife';
import { RUNTIME_STREAMS } from '../core/rng';
import { PART_KINDS } from '../content/parts';
import { ALLY_GIFT_TRIALS, type AllyGiftMemory } from '../game/ally-gifts';
import type {
  BossFlags, EgoCheckpoint, CarriedPlain, ExtraPart, ChallengeFlags, EchoKeptPlain, GenInputs, PlayerPart, PracticesPart, ProjectionsPart, RoomFlags, RoomsPart,
  RunSnapshot, SavedPickup, SavedProjection, StoryPart, TerrainEditPlain, ThingsPart, WorldPart,
} from './run-snapshot';
import { restoreSavedCrateCopies, unpackVoxels } from './run-snapshot';
import type { RunHeader } from './run-store';

/** Thrown inside the parse only, caught at its top: a field is not what the layout says. */
class Bad extends Error {}
const bad = (what: string): never => { throw new Bad(what); };

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);

const obj = (x: unknown, what: string): Obj => (isObj(x) ? x : bad(what));
const num = (x: unknown, what: string): number => (typeof x === 'number' && Number.isFinite(x) ? x : bad(what));
const int = (x: unknown, what: string): number => (Number.isInteger(x) ? (x as number) : bad(what));
const u32 = (x: unknown, what: string): number => { const n = int(x, what); return n >= 0 && n <= 0xffffffff ? n : bad(what); };
const str = (x: unknown, what: string): string => (typeof x === 'string' ? x : bad(what));
const bool = (x: unknown, what: string): boolean => (typeof x === 'boolean' ? x : bad(what));
const arr = <T>(x: unknown, what: string, item: (v: unknown, w: string) => T): T[] =>
  Array.isArray(x) ? x.map((v, i) => item(v, `${what}[${i}]`)) : bad(what);
const nullable = <T>(x: unknown, what: string, item: (v: unknown, w: string) => T): T | null => (x === null ? null : item(x, what));
const record = <T>(x: unknown, what: string, item: (v: unknown, w: string) => T): Record<string, T> => {
  const o = obj(x, what), out: Record<string, T> = {};
  for (const k of Object.keys(o)) out[k] = item(o[k], `${what}.${k}`);
  return out;
};
const oneOf = <T extends string>(x: unknown, what: string, values: readonly T[]): T =>
  (values as readonly unknown[]).includes(x) ? (x as T) : bad(what);
const pair = <A, B>(x: unknown, what: string, a: (v: unknown, w: string) => A, b: (v: unknown, w: string) => B): [A, B] =>
  Array.isArray(x) && x.length === 2 ? [a(x[0], what), b(x[1], what)] : bad(what);

function header(x: unknown): RunHeader {
  const o = obj(x, 'header');
  return {
    runVersion: int(o.runVersion, 'runVersion'), genVersion: int(o.genVersion, 'genVersion'),
    runId: str(o.runId, 'runId'), savedAt: num(o.savedAt, 'savedAt'), floor: int(o.floor, 'floor'),
    seedLabel: str(o.seedLabel, 'seedLabel'), playMs: num(o.playMs, 'playMs'),
  };
}

function echoKept(x: unknown, w: string): EchoKeptPlain {
  const o = obj(x, w);
  if (o.kind === 'practice') {
    // the pool is optional: a record written before it existed has none
    return o.pool === undefined ? { kind: 'practice', item: str(o.item, w) } : { kind: 'practice', item: str(o.item, w), pool: arr(o.pool, w, str) };
  }
  return { kind: oneOf(o.kind, w, ['bomb', 'key'] as const), count: int(o.count, w) };
}

function inputs(x: unknown): GenInputs {
  const o = obj(x, 'inputs');
  const out: GenInputs = {
    seed: u32(o.seed, 'seed'), mastery: int(o.mastery, 'mastery'), difficulty: num(o.difficulty, 'difficulty'),
    rootsPage: int(o.rootsPage, 'rootsPage'), echoFloor: nullable(o.echoFloor, 'echoFloor', int),
    echoKept: nullable(o.echoKept, 'echoKept', echoKept), staircase: bool(o.staircase, 'staircase'),
    // the mastery curve (issue #902) is optional: a snapshot written before it has none
    ...(o.rootsCurve === undefined ? {} : { rootsCurve: int(o.rootsCurve, 'rootsCurve') }),
  };
  if (o.branchMobilityOnly !== undefined) out.branchMobilityOnly = bool(o.branchMobilityOnly, 'branchMobilityOnly');
  if (o.rapportTierThree !== undefined) out.rapportTierThree = bool(o.rapportTierThree, 'rapportTierThree');
  if (o.wallSlideBranchOnly !== undefined) out.wallSlideBranchOnly = bool(o.wallSlideBranchOnly, 'wallSlideBranchOnly');
  if (o.finiteExterior !== undefined) out.finiteExterior = bool(o.finiteExterior, 'finiteExterior');
  if (o.rootsExitAltarBehind !== undefined) out.rootsExitAltarBehind = bool(o.rootsExitAltarBehind, 'rootsExitAltarBehind');
  if (o.rootsHome !== undefined) out.rootsHome = bool(o.rootsHome, 'rootsHome');
  if (o.rootsOnboarding !== undefined) out.rootsOnboarding = bool(o.rootsOnboarding, 'rootsOnboarding');
  if (o.lucidUnlocked !== undefined) out.lucidUnlocked = bool(o.lucidUnlocked, 'lucidUnlocked');
  if (o.treeLayout !== undefined) {
    const layout = obj(o.treeLayout, 'treeLayout');
    out.treeLayout = {
      ...(layout.taperedTrunk === undefined ? {} : { taperedTrunk: bool(layout.taperedTrunk, 'taperedTrunk') }),
      ...(layout.stagedStairs === undefined ? {} : { stagedStairs: bool(layout.stagedStairs, 'stagedStairs') }),
      ...(layout.nursery === undefined ? {} : { nursery: bool(layout.nursery, 'nursery') }),
      ...(layout.peacefulStairs === undefined ? {} : { peacefulStairs: bool(layout.peacefulStairs, 'peacefulStairs') }),
      ...(layout.parkourStairs === undefined ? {} : { parkourStairs: bool(layout.parkourStairs, 'parkourStairs') }),
    };
  }
  // a run saved before the heart well (issue #900) has no ascent: it resumes with the corner well
  if (o.ascent !== undefined) out.ascent = oneOf(o.ascent, 'ascent', ['corner', 'heart'] as const);
  return out;
}

function terrainEdit(x: unknown, w: string): TerrainEditPlain {
  const o = obj(x, w);
  const c = arr(o.chunk, w, int);
  if (c.length !== 3) bad(w);
  return { chunk: [c[0], c[1], c[2]], li: int(o.li, w), m: int(o.m, w), kind: int(o.kind, w) };
}

function world(x: unknown): WorldPart {
  const o = obj(x, 'world');
  const floors = arr(o.floors, 'floors', int), fingerprints = arr(o.fingerprints, 'fingerprints', u32);
  if (floors.length !== fingerprints.length || new Set(floors).size !== floors.length) bad('floors');
  const voxels = str(o.voxels, 'voxels');
  if (!unpackVoxels(voxels)) bad('voxels');
  return { floors, fingerprints, stories: arr(o.stories, 'stories', int), voxels, terrain: arr(o.terrain, 'terrain', terrainEdit) };
}

function rooms(x: unknown): RoomsPart {
  const o = obj(x, 'rooms');
  const room = (v: unknown, w: string): RoomFlags => {
    const r = obj(v, w);
    const revisited = r.revisited === undefined ? false : bool(r.revisited, w);
    return { id: int(r.id, w), cleared: bool(r.cleared, w), started: bool(r.started, w), ...(revisited ? { revisited: true } : {}) };
  };
  const challenge = (v: unknown, w: string): ChallengeFlags => { const r = obj(v, w); return { room: int(r.room, w), entries: int(r.entries, w), done: bool(r.done, w) }; };
  const boss = (v: unknown, w: string): BossFlags => {
    const r = obj(v, w);
    const defeated = bool(r.defeated, w);
    // a save from before issue #537 has no `rewarded`: its defeated boss was rewarded when it was defeated
    return { ...(r.lift === undefined ? {} : { lift: bool(r.lift, w) }), floor: int(r.floor, w), spawned: bool(r.spawned, w), defeated, open: bool(r.open, w), asked: bool(r.asked, w), warned: bool(r.warned, w), rewarded: r.rewarded === undefined ? defeated : bool(r.rewarded, w), ...(r.allyThisRun === undefined ? {} : { allyThisRun: bool(r.allyThisRun, w) }) };
  };
  return {
    ...(o.liftSpent === undefined ? {} : { liftSpent: int(o.liftSpent, 'liftSpent') }),
    visited: arr(o.visited, 'visited', int), activated: arr(o.activated, 'activated', int),
    rooms: arr(o.rooms, 'rooms', room), challenges: arr(o.challenges, 'challenges', challenge), bosses: arr(o.bosses, 'bosses', boss),
    room: int(o.room, 'room'), depth: int(o.depth, 'depth'), maxDepth: int(o.maxDepth, 'maxDepth'),
  };
}

function carried(x: unknown, w: string): CarriedPlain {
  if (typeof x === 'number') { const m = int(x, w); return m > 0 && m < 256 ? m : bad(w); }
  const o = obj(x, w);
  if (o.unexpectedSpent !== undefined && o.unexpectedSpent !== true) bad(w);
  if ('part' in o) return { part: str(o.part, w), ...(o.unexpectedSpent ? { unexpectedSpent: true as const } : {}) };
  const f: CarriedPlain = { potion: str(o.potion, w), ...(o.unexpectedSpent ? { unexpectedSpent: true as const } : {}) };
  if (o.iced !== undefined) { if (o.iced !== true) bad(w); f.iced = true; }
  if (o.extraSeconds !== undefined) {
    const seconds = int(o.extraSeconds, w);
    if (!f.iced || !Number.isSafeInteger(seconds) || seconds <= 0) bad(w);
    f.extraSeconds = seconds;
  }
  if (o.echo !== undefined) f.echo = str(o.echo, w);
  if (o.sips !== undefined) {
    const sips = int(o.sips, w);
    f.sips = sips > 0 ? sips : bad(w);
  }
  return f;
}

function things(x: unknown): ThingsPart {
  const o = obj(x, 'things');
  const rewardIds = new Set<string>();
  const pickup = (v: unknown, w: string): SavedPickup => {
    const p = obj(v, w);
    const outerRewardId = p.outerRewardId === undefined ? undefined : str(p.outerRewardId, w);
    if (outerRewardId !== undefined) {
      if (!isOuterAnchorId(outerRewardId) || rewardIds.has(outerRewardId) || p.type !== 'item' || typeof p.item !== 'string') bad(w);
      rewardIds.add(outerRewardId);
    }
    if (p.unexpectedSpent !== undefined && p.unexpectedSpent !== true) bad(w);
    if (p.hailed !== undefined && p.hailed !== true) bad(w);
    return {
      ...(p.hailed ? { hailed: true as const } : {}),
      ...(p.unexpectedSpent ? { unexpectedSpent: true as const } : {}),
      ...(outerRewardId !== undefined ? { outerRewardId } : {}),
      type: str(p.type, w), x: num(p.x, w), y: num(p.y, w), z: num(p.z, w), room: int(p.room, w),
      item: nullable(p.item, w, str), carried: nullable(p.carried, w, carried), heart: str(p.heart, w),
    };
  };
  const spot = (v: unknown, w: string) => { const s = obj(v, w); return { x: num(s.x, w), y: num(s.y, w), z: num(s.z, w) }; };
  const openedOuterChests = o.openedOuterChests === undefined ? undefined
    : arr(o.openedOuterChests, 'openedOuterChests', (v, w) => {
        const id = str(v, w);
        return isOuterAnchorId(id) ? id : bad(w);
      });
  if (openedOuterChests && (openedOuterChests.length > 1024 || new Set(openedOuterChests).size !== openedOuterChests.length)) {
    bad('openedOuterChests');
  }
  return {
    ...(openedOuterChests ? { openedOuterChests } : {}),
    chests: arr(o.chests, 'chests', (v, w) => { const c = obj(v, w); return { opened: bool(c.opened, w), refused: bool(c.refused, w) }; }),
    doors: arr(o.doors, 'doors', (v, w) => { const d = obj(v, w); return { locked: bool(d.locked, w), broken: bool(d.broken, w) }; }),
    pickups: arr(o.pickups, 'pickups', pickup),
    respawn: nullable(o.respawn, 'respawn', spot),
    labs: arr(o.labs, 'labs', (v, w) => { const l = obj(v, w); return { at: int(l.at, w), bulb: arr(l.bulb, w, carried), brews: int(l.brews, w) }; }),
    kitchens: arr(o.kitchens, 'kitchens', (v, w) => { const k = obj(v, w); return { at: int(k.at, w), cooks: int(k.cooks, w) }; }),
  };
}

function parseAllyGifts(x: unknown, w: string): AllyGiftMemory {
  const o = obj(x, w);
  const slot = u32(o.slot, w), joinedMs = int(o.joinedMs, w), trials = int(o.trials, w);
  const rooms = arr(o.rooms, w, u32);
  const given = arr(o.given, w, (k, at) => oneOf(k, at, PART_KINDS));
  const exchanges = arr(o.exchanges, w, (key, at) => {
    const k = str(key, at);
    return /^\d{1,10}:(?:listener|mender|cartographer):(?:heart|mind|mender|silk|shell)$/.test(k) ? k : bad(at);
  });
  const distinct = (list: readonly unknown[], max: number) => list.length <= max && new Set(list).size === list.length;
  if (!Number.isSafeInteger(joinedMs) || joinedMs < 0 || trials < 0 || trials > ALLY_GIFT_TRIALS
      || !distinct(rooms, 512) || !distinct(given, PART_KINDS.length) || !distinct(exchanges, 1024)) bad(w);
  return { slot, joinedMs, rooms, trials, given, exchanges };
}

function projections(x: unknown): ProjectionsPart {
  const o = obj(x, 'projections');
  const one = (v: unknown, w: string): SavedProjection => {
    const p = obj(v, w);
    return {
      id: int(p.id, w), def: str(p.def, w), tier: oneOf(p.tier, w, ['black', 'yellow', 'red'] as const), faction: oneOf(p.faction, w, ['projection', 'neutral', 'self'] as const),
      room: int(p.room, w), x: num(p.x, w), y: num(p.y, w), z: num(p.z, w), yaw: num(p.yaw, w),
      hp: num(p.hp, w), maxHp: num(p.maxHp, w), scale: num(p.scale, w), tags: arr(p.tags, w, str),
      ...(p.joined !== undefined ? { joined: u32(p.joined, `${w}.joined`) } : {}),
      ...(p.allyGifts !== undefined ? { allyGifts: parseAllyGifts(p.allyGifts, `${w}.allyGifts`) } : {}),
    };
  };
  const list = arr(o.list, 'list', one);
  const next = o.nextAllyGiftSlot === undefined ? undefined : u32(o.nextAllyGiftSlot, 'nextAllyGiftSlot');
  const slots = list.flatMap(p => p.allyGifts ? [p.allyGifts.slot] : []);
  if (new Set(slots).size !== slots.length || slots.some(slot => next === undefined || slot >= next)) bad('ally gifts');
  return {
    ...(next !== undefined ? { nextAllyGiftSlot: next } : {}),
    list,
    spawnSeq: arr(o.spawnSeq, 'spawnSeq', (v, w) => pair(v, w, int, int)),
    projectionTier: arr(o.projectionTier, 'projectionTier', (v, w) => pair(v, w, int, (t, tw) => oneOf(t, tw, ['black', 'yellow', 'red'] as const))),
    byId: record(o.byId, 'byId', (v, w) => arr(v, w, (e, ew) => pair(e, ew, int, (n, nw) => arr(n, nw, num)))),
    allies: record(o.allies, 'allies', (v, w) => arr(v, w, str)),
  };
}

function player(x: unknown): PlayerPart {
  const o = obj(x, 'player');
  const hand = arr(o.hand, 'hand', carried);
  if (o.handChargeVersion !== undefined && o.handChargeVersion !== RAPPORT_HAND_CHARGE_VERSION) bad('handChargeVersion');
  const handCharges = o.handCharges === undefined ? undefined : arr(o.handCharges, 'handCharges', (v, w): CubeCharge => {
    return decodeSavedCharge(v, o.handChargeVersion) ?? bad(w);
  });
  if (handCharges && (handCharges.length !== hand.length || handCharges.some((n, i) => n !== 0 && typeof hand[i] !== 'number'))) bad('handCharges');
  const affirmationCooldownMs = o.affirmationCooldownMs === undefined ? 0 : int(o.affirmationCooldownMs, 'affirmationCooldownMs');
  if (affirmationCooldownMs < 0 || affirmationCooldownMs > 1000) bad('affirmationCooldownMs');
  return {
    x: num(o.x, 'x'), y: num(o.y, 'y'), z: num(o.z, 'z'), yaw: num(o.yaw, 'yaw'), pitch: num(o.pitch, 'pitch'),
    hp: num(o.hp, 'hp'),
    layers: arr(o.layers, 'layers', (v, w) => { const l = obj(v, w); return { kind: str(l.kind, w), hp: num(l.hp, w) }; }),
    starT: num(o.starT, 'starT'),
    blood: nullable(o.blood, 'blood', (v, w) => { const b = obj(v, w); return { t: num(b.t, w) }; }),
    breath: num(o.breath, 'breath'), keys: int(o.keys, 'keys'), bombs: int(o.bombs, 'bombs'),
    hand, ...(handCharges?.some(Boolean) ? { handCharges, handChargeVersion: RAPPORT_HAND_CHARGE_VERSION } : {}), activeSlot: int(o.activeSlot, 'activeSlot'),
    polarity: oneOf(o.polarity, 'polarity', ['positive', 'negative'] as const), berserk: bool(o.berserk, 'berserk'),
    statuses: arr(o.statuses, 'statuses', (v, w) => pair(v, w, str, num)),
    ...(affirmationCooldownMs > 0 ? { affirmationCooldownMs } : {}),
    potions: arr(o.potions, 'potions', (v, w) => {
      const p = obj(v, w);
      const out: PlayerPart['potions'][number] = { potion: str(p.potion, w), rooms: num(p.rooms, w), locks: num(p.locks, w) };
      if (p.echo !== undefined) out.echo = str(p.echo, w);
      if (p.seconds !== undefined) out.seconds = num(p.seconds, w);
      if (p.totalSeconds !== undefined) out.totalSeconds = num(p.totalSeconds, w);
      return out;
    }),
  };
}

function pools(x: unknown): PracticesPart['pools'] {
  const o = obj(x, 'pools');
  return {
    taken: arr(o.taken, 'taken', str),
    reserved: arr(o.reserved, 'reserved', (v, w) => pair(v, w, str, str)),
    reservedIds: arr(o.reservedIds, 'reservedIds', str),
  };
}

function practices(x: unknown): PracticesPart {
  const o = obj(x, 'practices');
  return {
    items: arr(o.items, 'items', (v, w) => {
      if (typeof v === 'string') return v;
      const s = obj(v, w);
      return { id: str(s.id, w), stacks: int(s.stacks, w) };
    }),
    memory: record(o.memory, 'memory', (v, w) => record(v, w, num)),
    pools: pools(o.pools),
  };
}

function story(x: unknown): StoryPart {
  const o = obj(x, 'story');
  return {
    flags: record(o.flags, 'flags', bool), counters: record(o.counters, 'counters', num),
    lists: record(o.lists, 'lists', (v, w) => arr(v, w, str)), numbers: record(o.numbers, 'numbers', (v, w) => arr(v, w, num)),
  };
}

function words(x: unknown, w: string): [number, number, number, number] {
  const a = arr(x, w, u32);
  return a.length === 4 ? [a[0], a[1], a[2], a[3]] : bad(w);
}

function parseIceGuards(x: unknown, count: number): NonNullable<ExtraPart['iceGuards']> {
  if (!Array.isArray(x) || x.length > count) return bad('iceGuards');
  const ids = new Set<number>();
  return arr(x,'iceGuards',(v,w) => {
    const g = obj(v, w), id = int(g.id, w);
    const raw = g.variant === undefined ? undefined : int(g.variant, w);
    const variant = raw === undefined || isWardenRank(raw) ? raw : bad(w);
    const limit = wardenCellCount(variant);
    if (id < 0 || id >= count || ids.has(id) || !Array.isArray(g.missing) || g.missing.length > limit) return bad(w);
    ids.add(id);
    const missing = arr(g.missing, w, (n,k) => { const i = int(n,k); return i >= 0 && i < limit ? i : bad(k); });
    const seen = new Set(missing);
    const damageList = (raw: unknown, name: string, leg: boolean, max: number, cap: number) => {
      if (raw === undefined) return undefined;
      const field = `${w}.${name}`;
      if (!Array.isArray(raw) || raw.length > max) return bad(field);
      return arr(raw, field, (data, key): [number, number] => {
        const [i, damage] = pair(data, key, int, num);
        if (i < 0 || i >= limit || isWardenLeg(i) !== leg || seen.has(i) || damage <= 0 || damage >= cap) return bad(key);
        seen.add(i);
        return [i, damage];
      });
    };
    const legDamage = damageList(g.legDamage, 'legDamage', true, WARDEN_LEG_COUNT, wardenLegSnapshotCap(variant));
    const bodyDamage = damageList(g.bodyDamage, 'bodyDamage', false, limit - WARDEN_LEG_COUNT, wardenVoxelHardness(variant));
    return { id, x: num(g.x,w), z: num(g.z,w), yaw: num(g.yaw,w), fall: num(g.fall,w), gait: num(g.gait,w),
      ...(variant === undefined ? {} : { variant }), ...(legDamage === undefined ? {} : { legDamage }), ...(bodyDamage === undefined ? {} : { bodyDamage }),
      state: oneOf(g.state,w,['standing','falling','shattered'] as const), missing };
  });
}
function parseHomeMeetings(x: unknown): HomeRecord {
  const w = 'homeMeetings', o = obj(x, w);
  const set = <T extends string>(v: unknown, of: readonly T[]) => {
    const list = arr(v, w, (id, at) => oneOf(id, at, of));
    return new Set(list).size === list.length ? list : bad(w);
  };
  const met = set(o.met, HOME_IDS), done = set(o.done, HOME_IDS);
  if (done.some(id => !met.includes(id))) return bad(w);
  const garden = o.garden === undefined ? undefined : arr(o.garden, w, int);
  if (garden && (garden.some(m => !homeGardenAsks([]).includes(m)) || new Set(garden).size !== garden.length)) return bad(w);
  const blocks = o.blocks === undefined ? undefined : int(o.blocks, w);
  if (blocks !== undefined && (blocks < 0 || blocks > CHILD_BUILD_BLOCKS)) return bad(w);
  const page = o.page === undefined ? undefined : obj(o.page, w);
  return {
    met, done, ...(garden ? { garden } : {}), ...(blocks === undefined ? {} : { blocks }),
    ...(page ? { page: { page: str(page.page, w), block: int(page.block, w) } } : {}),
    ...(o.entered === undefined ? {} : { entered: set(o.entered, OUTER_LANDMARK_KEYS) }),
    ...(o.ways === undefined ? {} : { ways: set(o.ways, [...OUTER_LANDMARK_KEYS, ...HOME_IDS]) }),
  };
}

function extra(x: unknown): ExtraPart {
  const o = obj(x, 'extra');
  const habitatMemory = o.habitatMemory === undefined ? undefined : (() => {
    if (!Array.isArray(o.habitatMemory) || o.habitatMemory.length > 20000) return bad('habitatMemory');
    const seen = new Set<string>();
    return arr(o.habitatMemory, 'habitatMemory', (v, w) => {
      const a = obj(v, w), key = str(a.key, w), scale = num(a.scale, w), tags = arr(a.tags, w, str);
      if (!/^[a-zA-Z0-9,:._-]{1,160}$/.test(key) || seen.has(key) || scale < 1 || scale > 3 || tags.length > 128 || tags.some(t => t.length < 1 || t.length > 160) || new Set(tags).size !== tags.length) return bad(w);
      seen.add(key);
      return { key, scale, tags };
    });
  })();
  const exteriorPartClaims = o.exteriorPartClaims === undefined ? undefined : arr(o.exteriorPartClaims, 'exteriorPartClaims', (v, w) => typeof v === 'string' && /^(ice-giant|mountain-goat|golden-eagle|harbour-ray|harbour-shark):[a-zA-Z0-9,._:\-]{1,100}$/.test(v) ? v : bad(w));
  if (exteriorPartClaims && (exteriorPartClaims.length > 256 || new Set(exteriorPartClaims).size !== exteriorPartClaims.length)) bad('exteriorPartClaims');
  const harbourSpent = o.harbourSpent === undefined ? undefined : arr(o.harbourSpent, 'harbourSpent', (v, w) => Number.isInteger(v) && (v as number) >= 0 && (v as number) < RAY_SLOTS ? v as number : bad(w));
  if (harbourSpent && new Set(harbourSpent).size !== harbourSpent.length) bad('harbourSpent');
  const mountainWildlife = o.mountainWildlife === undefined ? undefined : (() => {
    if (!Array.isArray(o.mountainWildlife) || o.mountainWildlife.length > MOUNTAIN_SLOT_COUNT) return bad('mountainWildlife');
    const seen = new Set<number>();
    return arr(o.mountainWildlife, 'mountainWildlife', (v, w) => {
      const row = pair(v, w, int, (s, at) => oneOf(s, at, ['ally', 'released'] as const));
      if (row[0] < 0 || row[0] >= MOUNTAIN_SLOT_COUNT || seen.has(row[0])) return bad(w);
      seen.add(row[0]);
      return row;
    });
  })();
  const iceCount = o.iceSquadCount === undefined ? undefined : int(o.iceSquadCount, 'iceSquadCount');
  if (iceCount !== undefined && !isWardenSquadSize(iceCount)) bad('iceSquadCount');
  const iceBeamBlocks = o.iceBeamBlocks === undefined ? undefined : (() => {
    if (!Array.isArray(o.iceBeamBlocks) || o.iceBeamBlocks.length > WARDEN_BEAM_ICE_LIMIT) return bad('iceBeamBlocks');
    const seen = new Set<string>();
    return arr(o.iceBeamBlocks, 'iceBeamBlocks', (value, name): [number, number, number] => {
      const v = arr(value, name, int), key = v.join(',');
      if (v.length !== 3 || v.some(n => Math.abs(n) > 65536) || seen.has(key)) return bad(name);
      seen.add(key);
      return [v[0], v[1], v[2]];
    });
  })();
  const homeMeetings = o.homeMeetings === undefined ? undefined : parseHomeMeetings(o.homeMeetings);
  const ints = (v: unknown, w: string) => arr(v, w, int);
  return {
    tunnels: arr(o.tunnels, 'tunnels', (v, w) => pair(v, w, int, ints)),
    releases: arr(o.releases, 'releases', (v, w) => {
      if (!Array.isArray(v) || v.length !== 3) bad(w);
      const r = v as unknown[];
      const defs = arr(r[1], w, str), tiers = arr(r[2], w, (t, tw) => oneOf(t, tw, ['black', 'yellow', 'red'] as const));
      return defs.length === tiers.length ? [int(r[0], w), defs, tiers] as [number, string[], string[]] : bad(w);
    }),
    elder: nullable(o.elder, 'elder', (v, w) => {
      const e = obj(v, w);
      return { page: str(e.page, w), at: int(e.at, w), left: bool(e.left, w), enemyId: int(e.enemyId, w) };
    }),
    wanderLaps: arr(o.wanderLaps, 'wanderLaps', (v, w) => {
      if (!Array.isArray(v) || v.length !== 4) bad(w);
      const l = v as unknown[];
      return [int(l[0], w), bool(l[1], w), int(l[2], w), num(l[3], w)] as [number, boolean, number, number];
    }),
    summoner: arr(o.summoner, 'summoner', (v, w) => pair(v, w, int, int)),
    projectionSeq: arr(o.projectionSeq, 'projectionSeq', (v, w) => pair(v, w, int, int)),
    ...(iceCount === undefined ? {} : { iceSquadCount: iceCount }),
    ...(iceBeamBlocks === undefined ? {} : { iceBeamBlocks }),
    ...(o.iceGuards === undefined ? {} : { iceGuards: parseIceGuards(o.iceGuards, iceCount ?? 3) }),
    ...(harbourSpent ? { harbourSpent } : {}),
    ...(exteriorPartClaims ? { exteriorPartClaims } : {}),
    ...(habitatMemory ? { habitatMemory } : {}),
    ...(homeMeetings ? { homeMeetings } : {}),
    ...(mountainWildlife ? { mountainWildlife } : {}),
    worm: nullable(o.worm, 'worm', (v, w) => {
      const m = obj(v, w);
      return {
        ...(m.sanctuary !== undefined ? { sanctuary: bool(m.sanctuary, w) } : {}),
        ...(m.warmthVersion !== undefined ? { warmthVersion: (int(m.warmthVersion, w) === 1 ? 1 as const : bad(w)) } : {}),
        ...(m.returnRemaining !== undefined ? { returnRemaining: num(m.returnRemaining, w) } : {}),
        state: oneOf(m.state, w, ['hidden', 'gone', 'dead'] as const), warmth: num(m.warmth, w), tamed: bool(m.tamed, w),
        rodeTame: bool(m.rodeTame, w), rewarded: bool(m.rewarded, w), walked: num(m.walked, w), appearances: int(m.appearances, w),
        windows: arr(m.windows, w, num), rng: words(m.rng, w),
      };
    }),
    serpent: int(o.serpent, 'serpent'),
    rootsGuards: arr(o.rootsGuards, 'rootsGuards', (v, w) => pair(v, w, str, words)),
    lavaSpent: num(o.lavaSpent, 'lavaSpent'),
    sources: arr(o.sources, 'sources', (v, w) => {
      const m = obj(v, w);
      return { stat: str(m.stat, w), layer: oneOf(m.layer, w, ['add', 'mul', 'final'] as const), value: num(m.value, w), source: str(m.source, w) };
    }),
    book: nullable(o.book, 'book', (v, w) => {
      const b = obj(v, w);
      if (b.guideVersion !== undefined && b.guideVersion !== 1 && b.guideVersion !== 2) throw new Error('unknown book guide cursor version');
      return {
        visited: arr(b.visited, w, str), shown: int(b.shown, w), last: nullable(b.last, w, str), steps: int(b.steps, w),
        painted: arr(b.painted, w, (e, ew) => pair(e, ew, str, int)), here: nullable(b.here, w, str), ended: bool(b.ended, w),
        ...(b.guideVersion === 1 || b.guideVersion === 2 ? { guideVersion: b.guideVersion } : {}),
        ...(b.guideVersion === 2 && b.guidePages !== undefined ? { guidePages: int(b.guidePages, w + '.guidePages') } : {}),
      };
    }),
  };
}

function random(x: unknown): RunSnapshot['random'] {
  const o = obj(x, 'random');
  const out = {} as RunSnapshot['random'];
  for (const name of RUNTIME_STREAMS) out[name] = words(o[name], name);
  return out;
}

/** A parsed snapshot, or null when any field is missing or of the wrong kind (RUN-SAVE §8: the run is all or nothing).
 *  Unknown fields are dropped. Never throws. */
function parseEgo(x: unknown): EgoCheckpoint {
  const o = obj(x, 'ego');
  if (o.version !== 1) return bad('ego.version');
  const phase = oneOf(o.phase, 'ego.phase', ['collapse', 'cave', 'dialogue', 'sun']);
  const out: EgoCheckpoint = { version: 1, phase };
  const coord = (v: unknown, min: number, max: number) => {
    const n = num(v, 'ego.position'); return n >= min && n <= max ? n : bad('ego.bounds');
  };
  if(o.contact!==undefined){
    if(!Array.isArray(o.contact)||o.contact.length!==3)return bad('ego.contact');
    out.contact=[coord(o.contact[0],-17,17),coord(o.contact[1],1,19),coord(o.contact[2],982,1023)];
  }
  if(o.listening!==undefined){
    if(!Array.isArray(o.listening)||o.listening.length!==3||phase!=='dialogue'||!out.contact)return bad('ego.listening');
    out.listening=[coord(o.listening[0],-24,24),coord(o.listening[1],1,20),coord(o.listening[2],982,1023)];
  }
  if (o.steps !== undefined) out.steps=coord(o.steps,0,1000000);
  if (o.position !== undefined) {
    if (!Array.isArray(o.position) || o.position.length !== 3) return bad('ego.position');
    out.position = [coord(o.position[0], -64, 64), coord(o.position[1], -10, 95), coord(o.position[2], -2, 1026)];
  }
  if (o.script !== undefined) {
    const script = decodeEgoScript(o.script);
    if (!script || script.source !== 'local') return bad('ego.script');
    out.script = script;
  }
  if (o.cursor !== undefined) {
    const c = obj(o.cursor, 'ego.cursor'), next = int(c.next,'ego.cursor');
    if (c.version !== 1 || next < 0 || next > 11 || ![0,1,null].includes(c.previous as never) ||
      (next === 0) !== (c.previous === null)) return bad('ego.cursor');
    out.cursor = {version:1,next,previous:c.previous as 0|1|null};
  }
  if(o.edits!==undefined){
    if(!validateEgoCaveEdits(o.edits))return bad('ego.edits');
    out.edits=o.edits;
  }
  if (o.roster !== undefined) {
    const r = obj(o.roster,'ego.roster'), slots = obj(r.slots,'ego.slots');
    if (r.version !== 1 || Object.keys(slots).length > 620) return bad('ego.roster');
    const clean: NonNullable<EgoCheckpoint['roster']>['slots'] = {};
    for (const [k,v] of Object.entries(slots)) {
      if (!/^([0-9]|[12][0-9]|30):([0-9]|1[0-9])$/.test(k)) return bad('ego.slot');
      if (v === 'dead') clean[k]=v;
      else {
        const a=obj(v,'ego.actor');
        clean[k]={x:coord(a.x,-64,64),y:coord(a.y,-10,95),z:coord(a.z,-8,1032),hp:coord(a.hp,0,10000)};
      }
    }
    out.roster={version:1,slots:clean};
  }
  return out;
}

function parseJournal(x: unknown): NonNullable<RunSnapshot['egoJournal']> {
  const o=obj(x,'egoJournal'), handle=decodeEgoJournalHandle(o.handle);
  return {summary:cleanEgoJournalSummary(o.summary),...(handle?{handle}:{})};
}

export function parseRunSnapshot(raw: unknown): RunSnapshot | null {
  try {
    const o = obj(raw, 'snapshot');
    return restoreSavedCrateCopies({
      header: header(o.header), inputs: inputs(o.inputs), world: world(o.world), rooms: rooms(o.rooms), things: things(o.things),
      projections: projections(o.projections), player: player(o.player), practices: practices(o.practices), story: story(o.story),
      extra: extra(o.extra), random: random(o.random),
      ...(o.wake === undefined ? {} : { wake: oneOf(o.wake, 'wake', ['card', 'quiet'] as const) }),
      ...(o.ego === undefined ? {} : { ego: parseEgo(o.ego) }),
      ...(o.egoJournal===undefined?{}:{egoJournal:parseJournal(o.egoJournal)}),
      ...(o.debugAchievementsOff === undefined ? {} : { debugAchievementsOff: bool(o.debugAchievementsOff, 'debugAchievementsOff') }),
    }, o.copiedCrates);
  } catch {
    // a Bad field, or anything else a strange value set off: the run is dropped whole
    return null;
  }
}

/** The run part's JSON text to a snapshot, or null (bad JSON or a bad field). */
export function decodeRunSnapshot(text: string): RunSnapshot | null {
  try { return parseRunSnapshot(JSON.parse(text)); } catch { return null; }
}

import { ITEM_BY_ID, RETIRED_ITEM_BY_ID } from '../content/items';
import { MAT } from '../content/materials';
import { POTIONS } from '../content/potions';
import { PRESENCE_BY_ID } from '../content/presences';
import { COVENANT_PIECES } from '../content/presences/covenant';
import { MENDERS_THREAD } from '../content/presences/thread';
import { MASTERY_MAX, clampLevel } from '../content/tables/roots-mastery';
import { RUNTIME_STREAMS, RunRandom } from '../core/rng';
import { GEN_VERSION, decodeSeed, encodeSeed, formatSeed } from '../core/seed';
import { BASE_STATS } from '../core/stats';
import { difficultyOf } from '../enemies/difficulty';
import type { HeartKind } from '../content/heart-art';
import { isLayer } from '../entities/hearts';
import { ALLY_KINDS } from '../game/ally-tally';
import { WALK_SLOW_ITEM } from '../game/branch-gifts';
import { HOME_IDS } from '../game/home-meetings';
import { beingDef, carriedFrom } from '../game/run-carried';
import { WORM_KILL_PRACTICE } from '../game/worm-rewards';
import { isStackable } from '../items/types';
import { decodeSavedCharge, RAPPORT_HAND_CHARGE_VERSION } from '../physics/rapport-charge';
import { DEITIES } from '../sky/creatures/deities';
import { cloudOrderFor } from '../sky/floors/cloud-sanctuaries';
import { SPIRIT_MAX, type Animal } from '../sky/types';
import { FIRST_FLOOR, LAST_FLOOR } from '../world/floor';
import { LEAVES_GIFT_SPOT } from '../world/crown';
import { NEW_RUN_RULES } from '../world/new-run-rules';
import { OUTER_LANDMARK_KEYS, isOuterAnchorId } from '../world/outer-landmark';
import { REBUILT_NAMES, RUN_FATES, type RunFates } from './run-fates';
import { packVoxels, type CarriedPlain, type RunSnapshot } from './run-snapshot';
import { parseRunSnapshot } from './run-snapshot-parse';
import { classifyStored, type RunHeader } from './run-store';
import { RUN_VERSION } from './run-version';

type Obj = Record<string, unknown>;
type Section = keyof RunFates;

const LIST_MAX = 4096;
const COUNT_MAX = 1_000_000;
const CARRY_MAX = 99;
const RETURNING_PRESENCES: ReadonlySet<string> = new Set(['listener', 'boundary', 'gardener']);

const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
const objOf = (x: unknown): Obj => (isObj(x) ? x : {});
const listOf = (x: unknown): unknown[] => (Array.isArray(x) ? x.slice(0, LIST_MAX) : []);
const isText = (x: unknown): x is string => typeof x === 'string';
const own = (o: object, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k);
const whole = (x: unknown, min: number, max: number, fallback: number): number =>
  typeof x === 'number' && Number.isFinite(x) ? Math.min(max, Math.max(min, Math.floor(x))) : fallback;
const unique = <T>(list: readonly T[]): T[] => [...new Set(list)];
const texts = (x: unknown): string[] => unique(listOf(x).filter(isText));
const idOf = (x: unknown): string | null => (isText(x) ? x : isObj(x) && isText(x.id) ? x.id : null);
const isPractice = (id: unknown): id is string => isText(id) && (ITEM_BY_ID.has(id) || RETIRED_ITEM_BY_ID.has(id));

function seedOf(raw: Obj): number | null {
  const seed = objOf(raw.inputs).seed;
  if (Number.isInteger(seed) && (seed as number) >= 0 && (seed as number) <= 0xffffffff) return seed as number;
  const label = objOf(raw.header).seedLabel;
  return isText(label) ? decodeSeed(label.split('·')[0].trim()) : null;
}

function blankRun(seed: number, runId: string): RunSnapshot {
  const rng = new RunRandom(seed, GEN_VERSION);
  const random = {} as RunSnapshot['random'];
  for (const name of RUNTIME_STREAMS) random[name] = rng.streamState(name);
  return {
    wake: 'card',
    header: { runVersion: RUN_VERSION, genVersion: GEN_VERSION, runId, savedAt: 0, floor: FIRST_FLOOR, seedLabel: `${formatSeed(encodeSeed(seed))} · v${GEN_VERSION}`, playMs: 0 },
    inputs: { ...structuredClone(NEW_RUN_RULES), seed, mastery: 0, difficulty: 1, rootsPage: 1, echoFloor: null, echoKept: null, staircase: true, lucidUnlocked: false },
    world: { floors: [], fingerprints: [], stories: [], voxels: packVoxels([]), terrain: [] },
    rooms: { visited: [], activated: [], rooms: [], challenges: [], bosses: [], room: -1, depth: FIRST_FLOOR, maxDepth: FIRST_FLOOR },
    things: { chests: [], doors: [], pickups: [], respawn: null, labs: [], kitchens: [] },
    projections: { list: [], spawnSeq: [], projectionTier: [], byId: {}, allies: {} },
    player: {
      x: 0, y: 0, z: 0, yaw: 0, pitch: 0, hp: 0, layers: [], starT: 0, blood: null, breath: 0, keys: 0, bombs: 0, hand: [],
      activeSlot: 0, polarity: 'positive', berserk: false, statuses: [], potions: [],
    },
    practices: { items: [], memory: {}, pools: { taken: [], reserved: [], reservedIds: [] } },
    story: { flags: {}, counters: {}, lists: {}, numbers: {} },
    extra: {
      tunnels: [], releases: [], elder: null, wanderLaps: [], summoner: [], projectionSeq: [], worm: null, serpent: -1,
      rootsGuards: [], lavaSpent: 0, sources: [], book: null,
    },
    random,
  };
}

const known = (list: unknown, ok: (x: unknown) => boolean): unknown[] => listOf(list).filter(ok);

function lying(raw: Obj): string[] {
  return listOf(objOf(raw.things).pickups).flatMap(p => (isObj(p) && p.type === 'item' && isPractice(p.item) ? [p.item] : []));
}

function heldIds(raw: Obj): Set<string> {
  return new Set(listOf(objOf(raw.practices).items).map(idOf).filter(isPractice));
}

const omit = (value: unknown, names: readonly string[]): Obj => Object.fromEntries(Object.entries(objOf(value)).filter(([k]) => !names.includes(k)));

const CLEAN: Readonly<Record<string, (value: unknown, raw: Obj) => unknown>> = {
  'header.floor': v => whole(v, FIRST_FLOOR, LAST_FLOOR, FIRST_FLOOR),
  'header.playMs': v => whole(v, 0, Number.MAX_SAFE_INTEGER, 0),
  'inputs.mastery': v => whole(v, 0, MASTERY_MAX, 0),
  'inputs.difficulty': (v, raw) => (typeof v === 'number' && v >= 1 && v <= 2 ? v : difficultyOf(clampLevel(Number(objOf(raw.inputs).mastery)))),
  'inputs.staircase': () => true,
  'inputs.rootsPage': v => whole(v, 1, COUNT_MAX, 1),
  'inputs.echoFloor': v => (v === null ? null : whole(v, FIRST_FLOOR, LAST_FLOOR, FIRST_FLOOR)),
  'inputs.echoKept': v => {
    if (!isObj(v) || v.kind !== 'practice') return v;
    return isPractice(v.item) ? { ...v, ...(v.pool === undefined ? {} : { pool: known(v.pool, isPractice) }) } : null;
  },
  'rooms.maxDepth': (v, raw) => whole(v, FIRST_FLOOR, LAST_FLOOR, whole(objOf(raw.rooms).depth, FIRST_FLOOR, LAST_FLOOR, FIRST_FLOOR)),
  'rooms.bosses': v => known(v, b => isObj(b) && Number.isInteger(b.floor) && (b.floor as number) >= FIRST_FLOOR && (b.floor as number) <= LAST_FLOOR && (b.defeated === true || b.rewarded === true)),
  'things.openedOuterChests': v => texts(v).filter(isOuterAnchorId),
  'projections.byId': v => omit(v, REBUILT_NAMES.byId),
  'projections.allies': v => Object.fromEntries(Object.entries(objOf(v)).filter(([k]) => (ALLY_KINDS as readonly string[]).includes(k)).map(([k, list]) => [k, listOf(list).filter(isText)])),
  'player.layers': v => known(v, l => isObj(l) && isText(l.kind) && isLayer(l.kind as HeartKind)),
  'player.keys': v => whole(v, 0, CARRY_MAX, 0),
  'player.bombs': v => whole(v, 0, CARRY_MAX, 0),
  'player.hp': v => (typeof v === 'number' && v > 0 ? v : 0),
  'player.potions': v => known(v, p => isObj(p) && isText(p.potion) && own(POTIONS, p.potion)),
  'practices.items': (v, raw) => {
    const items = known(v, i => isPractice(idOf(i)));
    return lying(raw).includes(MENDERS_THREAD) && !items.some(i => idOf(i) === MENDERS_THREAD) ? [...items, MENDERS_THREAD] : items;
  },
  'practices.memory': v => Object.fromEntries(Object.entries(objOf(v)).filter(([id]) => isPractice(id))),
  'practices.pools': (v, raw) => {
    const held = heldIds(raw), left = new Set(lying(raw).filter(id => !held.has(id)));
    const taken = [...texts(objOf(v).taken), ...[...held].filter(id => !isStackable(ITEM_BY_ID.get(id) ?? RETIRED_ITEM_BY_ID.get(id)!))];
    return { taken: unique(taken).filter(id => isPractice(id) && !left.has(id)), reserved: [], reservedIds: [] };
  },
  'story.flags': (v, raw) => {
    const left = lying(raw), flags = omit(v, REBUILT_NAMES.flags);
    if (left.includes(WORM_KILL_PRACTICE)) delete flags.wormKnifeLaid;
    if (left.includes(WALK_SLOW_ITEM)) delete flags.branchesAll;
    return flags;
  },
  'story.counters': v => Object.fromEntries(Object.entries(omit(v, REBUILT_NAMES.counters)).map(([k, n]) => [k, typeof n === 'number' ? Math.min(k === 'spirit' ? SPIRIT_MAX : COUNT_MAX, Math.max(0, n)) : n])),
  'story.lists': (v, raw) => storyLists(omit(v, REBUILT_NAMES.lists), raw),
  'story.numbers': v => omit(v, REBUILT_NAMES.numbers),
  'extra.exteriorPartClaims': texts,
  'extra.harbourSpent': v => unique(listOf(v)),
  'extra.homeMeetings': v => homeMeetings(objOf(v)),
  'extra.releases': v => listOf(v).flatMap(row => {
    if (!Array.isArray(row) || !Array.isArray(row[1]) || !Array.isArray(row[2])) return [];
    const at = row[1].map((_, i) => i).filter(i => isText(row[1][i]) && beingDef(row[1][i]));
    return [[row[0], at.map(i => row[1][i]), at.map(i => row[2][i])]];
  }),
  'extra.sources': v => known(v, m => isObj(m) && isText(m.stat) && own(BASE_STATS, m.stat)),
};

function homeMeetings(o: Obj): unknown {
  const homes = HOME_IDS as readonly string[], castles = OUTER_LANDMARK_KEYS as readonly string[];
  const met = texts(o.met).filter(id => homes.includes(id));
  return {
    ...o, met, done: texts(o.done).filter(id => met.includes(id)),
    ...(o.entered === undefined ? {} : { entered: texts(o.entered).filter(id => castles.includes(id)) }),
    ...(o.ways === undefined ? {} : { ways: texts(o.ways).filter(id => homes.includes(id) || castles.includes(id)) }),
  };
}

function storyLists(lists: Obj, raw: Obj): Obj {
  const held = heldIds(raw), claimed = new Set(texts(lists.cloudGifts));
  const gifted = (animal: Animal): boolean => {
    const gift = DEITIES[animal].won.gift;
    return !!gift && (claimed.has(gift) || (gift !== LEAVES_GIFT_SPOT.item && held.has(gift)));
  };
  const won = texts(lists.cloudWins), order = cloudOrderFor(won);
  const first = order.findIndex(animal => !won.includes(animal) && !gifted(animal));
  const cloudWins = order.slice(0, first < 0 ? order.length : first);
  const cloudGifts = cloudWins.filter(gifted).map(animal => DEITIES[animal].won.gift!);
  const codex = texts(lists.codex).filter(id => PRESENCE_BY_ID.has(id as never));
  const covenant = texts(lists.covenant).filter(id => (COVENANT_PIECES as readonly string[]).includes(id));
  if (lying(raw).includes(MENDERS_THREAD) && !covenant.includes('thread')) covenant.push('thread');
  const { cloudWins: _wins, cloudGifts: _gifts, ...rest } = lists;
  return {
    ...rest, codex, covenant, gone: gonePresences(lists, codex, raw),
    ...(cloudWins.length ? { cloudWins, cloudGifts } : {}),
    secretGiven: texts(lists.secretGiven).filter(id => id === 'silk' || id === 'shell'),
  };
}

function gonePresences(lists: Obj, codex: readonly string[], raw: Obj): string[] {
  const before = texts(lists.gone);
  if (Array.isArray(lists.departed)) return unique([...before, ...texts(lists.departed)]).filter(id => PRESENCE_BY_ID.has(id as never) && !RETURNING_PRESENCES.has(id));
  const here = new Set(listOf(objOf(raw.projections).list).map(e => (isObj(e) ? e.def : null)));
  const given = objOf(objOf(raw.story).flags).elderGiven === true;
  return unique([...before, ...codex.filter(id => !here.has(id) && !RETURNING_PRESENCES.has(id) && (id !== 'elder' || given))]);
}

function handOf(raw: Obj): Pick<RunSnapshot['player'], 'hand' | 'handCharges' | 'handChargeVersion' | 'activeSlot'> {
  const player = objOf(raw.player), charges = listOf(player.handCharges), crates = objOf(raw.copiedCrates);
  const copied = new Set(crates.version === 1 ? texts(crates.addresses) : []);
  const slots = listOf(player.hand).flatMap((carried, i) => {
    if (typeof carried !== 'number' && !isObj(carried)) return [];
    const thing = (carried === MAT.crate && copied.has(`hand:${i}`) ? MAT.affirmedcrate : carried) as CarriedPlain;
    if (typeof thing === 'object' && 'potion' in thing && !own(POTIONS, String(thing.potion))) return [];
    if (carriedFrom(thing) === undefined || !fitsHand(thing)) return [];
    const charge = typeof thing === 'number' ? (decodeSavedCharge(charges[i], player.handChargeVersion) ?? 0) : 0;
    return [{ i, thing, charge }];
  });
  return {
    hand: slots.map(s => s.thing),
    ...(slots.some(s => s.charge !== 0) ? { handCharges: slots.map(s => s.charge), handChargeVersion: RAPPORT_HAND_CHARGE_VERSION } : {}),
    activeSlot: Math.max(0, slots.findIndex(s => s.i === player.activeSlot)),
  };
}

const PROBE = blankRun(0, 'probe');
const fitsHand = (thing: CarriedPlain): boolean => parseRunSnapshot({ ...PROBE, player: { ...PROBE.player, hand: [thing] } }) !== null;

function keepField(run: RunSnapshot, section: Section, field: string, value: unknown): RunSnapshot {
  const put = (v: unknown): RunSnapshot => ({ ...run, [section]: { ...run[section], [field]: v } });
  const fits = (v: unknown): boolean => parseRunSnapshot({ ...PROBE, [section]: { ...PROBE[section], [field]: v } }) !== null;
  if (fits(value)) return put(value);
  if (Array.isArray(value)) {
    const list = value.filter(v => fits([v]));
    return fits(list) ? put(list) : run;
  }
  if (!isObj(value)) return run;
  for (const k of Object.keys(value)) {
    const rest = omit(value, [k]);
    if (Object.keys(rest).length && fits(rest)) return put(rest);
  }
  let kept: Obj = {};
  for (const [k, v] of Object.entries(value)) {
    if (fits({ ...kept, [k]: v })) kept = { ...kept, [k]: v };
    else if (Array.isArray(v)) {
      const list = v.filter(e => fits({ ...kept, [k]: [e] }));
      if (fits({ ...kept, [k]: list })) kept = { ...kept, [k]: list };
    }
  }
  return Object.keys(kept).length ? put(kept) : run;
}

export function migrateRun(raw: unknown): RunSnapshot | null {
  try {
    if (!isObj(raw) || !isObj(raw.header) || !isObj(raw.player) || !isObj(raw.practices)) return null;
    const { runVersion, genVersion, runId } = raw.header;
    if (!Number.isInteger(runVersion) || !Number.isInteger(genVersion) || !isText(runId) || !runId) return null;
    if (classifyStored(raw.header as unknown as RunHeader, { runVersion: RUN_VERSION, genVersion: GEN_VERSION }) !== 'older') return null;
    const seed = seedOf(raw);
    if (seed === null) return null;
    let run = blankRun(seed, runId);
    for (const section of Object.keys(RUN_FATES) as Section[]) {
      const old = objOf(raw[section]), fates = RUN_FATES[section] as Readonly<Record<string, string>>;
      for (const field of Object.keys(fates)) {
        if (fates[field] !== 'kept' || (section === 'inputs' && field === 'seed')) continue;
        const clean = CLEAN[`${section}.${field}`];
        if (old[field] === undefined && !(section === 'story' || section === 'practices' || clean === CLEAN['rooms.maxDepth'])) continue;
        run = keepField(run, section, field, clean ? clean(old[field], raw) : old[field]);
      }
    }
    run = { ...run, player: { ...run.player, handCharges: undefined, handChargeVersion: undefined, ...handOf(raw) } };
    for (const part of ['egoJournal', 'debugAchievementsOff'] as const) {
      if (raw[part] !== undefined && parseRunSnapshot({ ...PROBE, [part]: raw[part] })) run = { ...run, [part]: raw[part] };
    }
    return parseRunSnapshot(JSON.parse(JSON.stringify(run)));
  } catch {
    return null;
  }
}

export function migrateRunText(text: string): RunSnapshot | null {
  try { return migrateRun(JSON.parse(text)); } catch { return null; }
}

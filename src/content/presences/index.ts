import type { EnemyDef } from '../../enemies/types';
import type { Rng, RunRandom } from '../../core/rng';
import type { MessageKey } from '../../i18n';
import type { Carried } from '../../entities/player';
import { LAST_FLOOR, level } from '../levels';
import { GARDEN_MATERIALS } from '../materials';
import type { PartKind } from '../parts';
import { isFlask } from '../potions';
import echo from './echo';
import gardener from './gardener';
import listener from './listener';
import trickster from './trickster';
import wanderer from './wanderer';
import elder from './elder';
import cartographer from './cartographer';
import child from './child';
import mender from './mender';

export type PresenceId = 'gardener' | 'listener' | 'trickster' | 'echo' | 'wanderer' | 'elder' | 'cartographer' | 'child' | 'mender';

export type RoomPresence = PresenceId | 'boundary';

export const PRESENCES: readonly EnemyDef[] = [gardener, listener, trickster, echo, wanderer, elder, cartographer, child, mender];
export const PRESENCE_BY_ID: ReadonlyMap<string, EnemyDef> = new Map(PRESENCES.map(p => [p.id, p]));

/** What a presence takes: one kind of monster part, any part (the Mender's two shards pick their kinds), or nothing (the
*  Wanderer asks for no part and offers nothing: it only walks with you; the Echo gives back what it kept, and asks for nothing). */
export type PresenceKey = PartKind | 'any' | 'none' | 'garden';

export const PRESENCE_KEY: Record<PresenceId, PresenceKey> = {
  // the Trickster asks for no part: its price is a red heart container of the player's own (tricksterTrades)
  gardener: 'garden', listener: 'heart', trickster: 'none', echo: 'none', wanderer: 'none', elder: 'none', cartographer: 'mind', child: 'none',
  mender: 'any',
};

/** The presences that ask a question on a choice card instead of an offer of a part: the card's options and its question. */
export const PRESENCE_CHOICE: Partial<Record<PresenceId, { question: MessageKey; options: readonly MessageKey[] }>> = {
  cartographer: { question: 'presence.cartographer.question', options: ['presence.cartographer.opt.map'] },
};

export function unlocksPresence(id: PresenceId, carried: Carried | undefined): boolean {
  const key = PRESENCE_KEY[id];
  if (key === 'none') return carried === undefined;
  // the Gardener's agreement: leaves, living wood and grass, all three on one card (GARDENER.md)
  if (key === 'garden') return typeof carried === 'number' && GARDEN_MATERIALS.includes(carried);
  if (typeof carried !== 'object' || isFlask(carried)) return false;
  return key === 'any' || carried.kind === key;
}

/** The presences whose agreement names several parts on one card (AGREEMENTS.md, multi-part cards; owner, #228, D11): how
 *  many parts, each of a different kind. The Mender asks for two shards of different kinds, to mend a vessel (the design's
 *  three shards scaled to floors 3 to 5, where an agreement asks for two things). The others ask for one. */
export const PRESENCE_PARTS: Partial<Record<PresenceId, number>> = { mender: 2, gardener: GARDEN_MATERIALS.length };

/** The most objects one card may name (the design's largest agreement: three shards). */
export const MAX_OFFER_PARTS = 3;

/** One object a card names: its hand slot and what is in it. */
export interface OfferPick { index: number; carried: Carried }

/** The presences whose multi-part card may name fewer parts than it asks for: the card names what the hand holds of the
 *  parts still asked (one, two or all three), and the rest is asked on a later visit (GARDENER.md, owner's ruling). */
export const PARTIAL_OFFERS: ReadonlySet<PresenceId> = new Set<PresenceId>(['gardener']);

/** The materials the Gardener still asks for, in order: those it has not taken yet (`given`). */
export function gardenerAsks(given: readonly number[]): number[] {
  return GARDEN_MATERIALS.filter(m => !given.includes(m));
}

/** The offer of a presence: the hand slot it takes and the part, or no slot (index -1) for a presence that takes nothing.
 *  A multi-part agreement (PRESENCE_PARTS) also names the other parts in `rest`, each of a kind not yet named, read from
 *  the interaction item down; with too few kinds in hand there is no offer, and nothing is named, unless the presence is
 *  a partial one (PARTIAL_OFFERS), which names whatever of its parts the hand holds. `given` are the materials the
 *  Gardener has already taken: it never asks for them again. */
export function findPresenceOffer(id: PresenceId, hand: readonly Carried[], given: readonly number[] = []): { index: number; carried?: Carried; rest?: OfferPick[] } | undefined {
  if (PRESENCE_KEY[id] === 'none') return { index: -1 };
  const want = Math.min(MAX_OFFER_PARTS, PRESENCE_PARTS[id] ?? 1);
  const picks: OfferPick[] = [];
  const kinds = new Set<string>();
  for (let index = hand.length - 1; index >= 0 && picks.length < want; index--) {
    const carried = hand[index];
    if (carried === undefined || (typeof carried === 'number' && given.includes(carried)) || !unlocksPresence(id, carried)) continue;
    if (want > 1) {
      const kind = typeof carried === 'object' && !isFlask(carried) ? carried.kind : String(carried);
      if (kinds.has(kind)) continue;
      kinds.add(kind);
    }
    picks.push({ index, carried });
  }
  if (!picks.length || (picks.length < want && !PARTIAL_OFFERS.has(id))) return undefined;
  const [first, ...rest] = picks;
  return rest.length ? { ...first, rest } : first;
}

/** The question of an offer's card, where the presence says plainly what it gives back. Presences not listed ask the
 *  plain question ("Offer {item} to {presence}?"). */
export const PRESENCE_OFFER_QUESTION: Partial<Record<PresenceId, MessageKey>> = {
  trickster: 'presence.offer.trade.question',
  gardener: 'presence.offer.gardener.question',
  child: 'presence.offer.child.build',
  mender: 'presence.offer.mender.question',
};

/** The presences whose offer is a gift to take, not a part to give: the card says Take and Decline, not Give and Keep. */
export const GIFT_OFFER: ReadonlySet<PresenceId> = new Set<PresenceId>(['child']);

export interface PresenceTalk {
  name: MessageKey;
  lines: readonly MessageKey[];
  silent: MessageKey;
  hint: MessageKey;
  /** Gives a reward when its offer is accepted (the game rolls it from the run's `drops` stream). */
  drops: boolean;
  /** The line a presence says when the player declines its offer, before it leaves (the Trickster laughs). */
  farewell?: MessageKey;
}

export const PRESENCE_TALK: Record<PresenceId, PresenceTalk> = {
  gardener: { name: 'presence.gardener.name', lines: ['presence.gardener.1', 'presence.gardener.2'], silent: 'presence.gardener.silent', hint: 'presence.gardener.hint', drops: false },
  listener: { name: 'presence.listener.name', lines: ['presence.listener.1', 'presence.listener.2'], silent: 'presence.listener.silent', hint: 'presence.listener.hint', drops: true },
  trickster: {
    name: 'presence.trickster.name', lines: ['presence.trickster.1', 'presence.trickster.2'], silent: 'presence.trickster.silent',
    hint: 'presence.trickster.hint', drops: true, farewell: 'presence.trickster.laugh',
  },
  echo: { name: 'presence.echo.name', lines: ['presence.echo.1', 'presence.echo.2'], silent: 'presence.echo.silent', hint: 'presence.echo.hint', drops: false },
  elder: { name: 'presence.elder.name', lines: ['presence.elder.1', 'presence.elder.2'], silent: 'presence.elder.silent', hint: 'presence.elder.hint', drops: false },
  child: {
    name: 'presence.child.name', lines: ['presence.child.1', 'presence.child.2'], silent: 'presence.child.silent',
    hint: 'presence.child.hint', drops: true,
  },
  cartographer: { name: 'presence.cartographer.name', lines: ['presence.cartographer.1', 'presence.cartographer.2'], silent: 'presence.cartographer.silent', hint: 'presence.cartographer.hint', drops: false },
  wanderer: {
    name: 'presence.wanderer.name', lines: ['presence.wanderer.1', 'presence.wanderer.2'], silent: 'presence.wanderer.silent',
    hint: 'presence.wanderer.1', drops: true,
  },
  mender: {
    name: 'presence.mender.name', lines: ['presence.mender.1', 'presence.mender.2'], silent: 'presence.mender.silent',
    hint: 'presence.mender.hint', drops: true,
  },
};

/** Whether a presence leaves when the player declines its offer (the Trickster and the Wanderer do; the others wait). */
export function leavesOnDecline(id: PresenceId): boolean {
  return PRESENCE_TALK[id].farewell !== undefined;
}

/** A presence that completes its exchange leaves, in the frame the exchange completes: its room is ordinary again, and its
 *  silence goes with it (docs/design/built/presences/LISTENER.md; owner, #640). A presence that gives a reward leaves on its
 *  gift (the Trickster also when its trade is declined). The Gardener leaves when its whole agreement is given, not on a
 *  partial give (game.ts). The Cartographer leaves on its chart when no secret is left (acceptCartographerMind), so it is
 *  not listed here. The Elder keeps its place (DWELLERS). */
export function leavesAfterOffer(id: PresenceId): boolean {
  if (DWELLERS.has(id) || WALKERS.has(id)) return false;
  return PRESENCE_TALK[id].drops || id === 'gardener';
}

/** Presences that keep their place after their exchange: only the Elder (ELDER.md). Every other presence that offers an
 *  exchange leaves once it is complete (owner, #640). */
export const DWELLERS: ReadonlySet<PresenceId> = new Set<PresenceId>(['elder']);

/** Presences that walk after their offer is taken, and give their reward when the walk is done (WANDERER.md): they stay in
 *  the world until then, and the Take does not give the gift. */
export const WALKERS: ReadonlySet<PresenceId> = new Set<PresenceId>(['wanderer']);

export const TALK_REACH = 2.2;

export const PRESENCE_REPLY_MS = 4000;

export function answerDue(last: number | undefined, now: number): boolean {
  return last === undefined || now - last >= PRESENCE_REPLY_MS;
}

export function pushedOut(px: number, pz: number, cx: number, cz: number, reach: number): { x: number; z: number } | null {
  const dx = px - cx, dz = pz - cz, d = Math.hypot(dx, dz);
  if (d >= reach || d === 0) return null;
  const k = reach / d;
  return { x: cx + dx * k, z: cz + dz * k };
}

export const SILENCE_REACH = 2;
export const LIFT_REACH = 8;

export function presenceReaction(polarity: 'positive' | 'negative', distance: number): 'silence' | 'lift' | null {
  if (polarity === 'negative') return distance < SILENCE_REACH ? 'silence' : null;
  return distance < LIFT_REACH ? 'lift' : null;
}

/** The first floor on which the Trickster may wait, in a dead end (TRICKSTER.md). */
export const TRICKSTER_FIRST_FLOOR = 3;

/** The floor on which this run's Trickster waits: one seeded floor from TRICKSTER_FIRST_FLOOR on, so a run meets it once.
 *  Read from the run's root, never from the player. */
export function tricksterFloorOf(run: RunRandom): number {
  const floors: number[] = [];
  for (let k = TRICKSTER_FIRST_FLOOR; k <= LAST_FLOOR; k++) floors.push(k);
  return run.fork('presence', 'trickster').pick(floors);
}

/** The Trickster's price: one red heart container (the stat maxHearts) of the player's own, never a part (TRICKSTER.md). */
export const TRICKSTER_CONTAINER_PRICE = 1;

/** The stat source of the Trickster's trade (the stat sheet clears it on a new run). */
export const TRICKSTER_SOURCE = 'trickster';

/** What the Trickster sees of the player's hearts: the red heart containers and how many other hearts are held (special
 *  hearts, a blood heart filling, a star). */
export interface HeartsHeld { containers: number; others: number }

/** The Trickster is hidden only with exactly one red heart container and no other heart of any kind. It is shown with two
 *  or more containers, or with any other heart, with or without containers (TRICKSTER.md). */
export function tricksterVisible(held: HeartsHeld): boolean {
  return !(Math.floor(held.containers) === 1 && held.others === 0);
}

/** The trade needs its price and one container left: two red containers or more. Shown without it, the Trickster names
 *  its trade and does not offer it. */
export function tricksterTrades(held: HeartsHeld): boolean {
  return Math.floor(held.containers) >= TRICKSTER_CONTAINER_PRICE + 1;
}

/** The answer to the Trickster's trade card, from the hearts the player held when the card was shown (`offered`) and when
 *  the answer comes (`answered`). No card, nothing. A decline leaves with its laugh. An accept takes the trade only if the
 *  player still has two containers; otherwise it takes nothing and leaves quietly (TRICKSTER.md). */
export type TricksterAnswer = 'none' | 'leave' | 'quiet' | 'trade';

export function tricksterAnswer(offered: HeartsHeld | undefined, answered: HeartsHeld, accept: boolean): TricksterAnswer {
  if (!offered || !tricksterTrades(offered)) return 'none';
  if (!accept) return 'leave';
  return tricksterTrades(answered) ? 'trade' : 'quiet';
}

/** The health the player keeps after a container is taken: never above the new maximum. */
export function healthWithin(hp: number, maxHp: number): number {
  return Math.min(hp, maxHp);
}

/** The Wanderer's floors: one or two from floor 1 to the last floor, drawn from the run's root with weights 3 (one floor) to
 *  2 (two floors). Read from the run's root, never from the player (WANDERER.md, proposed). */
export const WANDERER_COUNT_TABLE: readonly (readonly [number, number])[] = [[1, 3], [2, 2]];

export function wandererFloorsOf(run: RunRandom): number[] {
  const r = run.fork('presence', 'wanderer');
  const count = r.weighted(WANDERER_COUNT_TABLE);
  const floors: number[] = [];
  for (let k = 1; k <= LAST_FLOOR; k++) floors.push(k);
  const out: number[] = [];
  while (out.length < count && floors.length) out.push(floors.splice(Math.floor(r.next() * floors.length), 1)[0]);
  return out.sort((a, b) => a - b);
}

/** The plan room the Wanderer walks on this floor, or -1 when it does not wait here. `candidates` are the plan's rooms that
 *  may hold it (one-cell normal rooms). Drawn from the floor's own fork, and decided before the rooms are carved, because
 *  its room is carved from its own circuit template (WANDERER.md, rooms.ts WANDERER_ROOM). */
export function wandererRoomOf(run: RunRandom, floor: number, candidates: readonly number[]): number {
  if (!candidates.length || !wandererFloorsOf(run).includes(floor)) return -1;
  return run.fork('floor', floor, 'wanderer').pick(candidates);
}

/** The first floor on which the Elder may wait: floor 5 and every floor below it, to the last (ELDER.md, owner's ruling). */
export const ELDER_FIRST_FLOOR = 5;

/** The Elder's floor: one seeded floor from ELDER_FIRST_FLOOR to the last floor, drawn from the run's root. */
export function elderFloorOf(run: RunRandom): number {
  const floors: number[] = [];
  for (let k = ELDER_FIRST_FLOOR; k <= LAST_FLOOR; k++) floors.push(k);
  return run.fork('presence', 'elder').pick(floors);
}

/** The Cartographer's and the Child's floor: one seeded floor each from floor 1 to the last (CARTOGRAPHER.md and CHILD.md,
 *  proposed: the Tree and the Cellar of Habits are not built). Never the tutorial. */
export function dwellerFloorOf(run: RunRandom, id: 'cartographer' | 'child'): number {
  const floors: number[] = [];
  for (let k = 1; k <= LAST_FLOOR; k++) floors.push(k);
  return run.fork('presence', id).pick(floors);
}

/** The direction of a room from another, read from the map's cells (dx east, dz south): the word the Cartographer says. */
export function directionOf(dx: number, dz: number): 'here' | 'north' | 'south' | 'east' | 'west' {
  if (dx === 0 && dz === 0) return 'here';
  if (Math.abs(dx) >= Math.abs(dz)) return dx > 0 ? 'east' : 'west';
  return dz > 0 ? 'south' : 'north';
}

export interface PlacedRoom { type: string; enemies: string[]; presence?: RoomPresence; template?: string }

/** The Mender's floors: the vaults of floors 3 to 5, the last floors that keep a vault (MENDER.md, proposed: the Zone III
 *  vault rule). The Mender waits on this floor, and comes only once the player has opened a vault there. Read from the
 *  run's root, never from the player. */
export const MENDER_FLOORS: readonly number[] = [3, 4, 5];

export function menderFloorOf(run: RunRandom): number {
  return run.fork('presence', 'mender').pick([...MENDER_FLOORS]);
}

/** Whether the Mender comes to a vault opened on `floor`: once per run, and only on its seeded floor (MENDER.md). */
export function menderComesTo(run: RunRandom, floor: number, came: boolean): boolean {
  return !came && floor === menderFloorOf(run);
}

export interface MessengerPlan {
  /** Per room, whether it is a dead end of the floor plan (one doorway). Aligned with the rooms. */
  deadEnds: readonly boolean[];
  /** The run's Trickster floor (tricksterFloorOf). */
  tricksterFloor: number;
  /** The depth the last run faded on (the save's `fade`), or undefined. The Echo waits there, once; it is set only when the
   *  death kept something (ECHO.md). */
  echoFloor?: number;
  /** The floors on which this run's Elder and Cartographer wait (elderFloorOf, dwellerFloorOf); none when absent. */
  elderFloor?: number;
  cartographerFloor?: number;
  /** The floor on which this run's Child waits (dwellerFloorOf 'child'); none when absent. */
  childFloor?: number;
}

/** One Listener per Tree floor, in a quiet normal room; with `deepListeners`, one per random floor as well. */
export function placePresences(rooms: PlacedRoom[], floor: number, rng: Rng, deepListeners = false): void {
  // from QUIET_DEEP_GENERATION (#488) the random floors 6 to 9 keep a Listener too, in one of their quiet rooms
  const kind = level(floor).kind;
  if (floor === 0 || (kind !== 'tree' && !(deepListeners && kind === 'random'))) return;
  const normal = rooms.filter(r => r.type === 'normal' && r.presence === undefined);
  if (!normal.length) return;
  const quiet = normal.filter(r => r.enemies.length === 0);
  const room = rng.pick(quiet.length ? quiet : normal);
  room.enemies = [];
  room.presence = 'listener';
}

/** The Trickster waits in a dead end of its floor, and the Echo where the last run faded. Both are normal rooms that
 *  hold no presence yet (so never the start, and never the Listener's room); both are cleared of projections. Runs after
 *  placePresences, so the order of the draws is fixed. */
export function placeMessengers(rooms: PlacedRoom[], floor: number, rng: Rng, plan: MessengerPlan): void {
  if (floor === 0) return;
  const free = rooms.map((_, i) => i).filter(i => rooms[i].type === 'normal' && rooms[i].presence === undefined);
  if (plan.tricksterFloor === floor && free.length) {
    const dead = free.filter(i => plan.deadEnds[i]);
    const room = rooms[rng.pick(dead.length ? dead : free)];
    room.enemies = [];
    room.presence = 'trickster';
  }
  if (plan.echoFloor === floor) {
    const left = rooms.map((_, i) => i).filter(i => rooms[i].type === 'normal' && rooms[i].presence === undefined);
    const quiet = left.filter(i => rooms[i].enemies.length === 0);
    const pool = quiet.length ? quiet : left;
    if (pool.length) {
      const room = rooms[rng.pick(pool)];
      room.enemies = [];
      room.presence = 'echo';
    }
  }
  // the Elder, the Cartographer and the Child last, each in a quiet normal room that holds no other presence (the Elder's
  // floors are the lower ones: ELDER_FIRST_FLOOR)
  for (const [id, at] of [['elder', plan.elderFloor], ['cartographer', plan.cartographerFloor], ['child', plan.childFloor]] as const) {
    if (at !== floor) continue;
    const left = rooms.map((_, i) => i).filter(i => rooms[i].type === 'normal' && rooms[i].presence === undefined);
    const quiet = left.filter(i => rooms[i].enemies.length === 0);
    const pool = quiet.length ? quiet : left;
    if (pool.length) {
      const room = rooms[rng.pick(pool)];
      room.enemies = [];
      room.presence = id;
    }
  }
}

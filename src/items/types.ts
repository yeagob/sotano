// What an item (or a synergy) is. See docs/ITEMS.md for the full picture.
//
// An item never reaches into the game directly. It is a bundle of *effects*:
//   - stat modifiers (layered, recomputed from scratch), and
//   - hooks on game events (mutate or cancel the event's payload),
// plus an optional one-shot `onGain`. Effects are installed under a source id and removed by
// that id, so gaining, losing or restoring items never leaves anything behind.

import type { DamageKind } from '../core/damage';
import type { EventCtx } from '../core/events';
import type { Rng } from '../core/rng';
import type { StatLayer, StatName, Stats } from '../core/stats';
import type { ActorId, ActorKind, Owner } from '../entities/actors';
import type { GameBus, GameEvents, IntentSpec, PickupKind, WeaponId } from '../game/events';
import type { Polarity } from '../combat/polarity';
import type { Params } from '../i18n';

/** What effects can do to the world. A small facade so items never depend on `Game`. */
export interface ItemApi {
  bus: GameBus;
  stats(): Stats;
  has(itemId: string): boolean;
  /** Number of held copies of this practice, not per-copy drink stacks. */
  copies(): number;
  hasTag(tag: string): boolean;
  /** Materials in your hand, bottom to top. */
  held(): readonly number[];
  /** Deterministic randomness for item effects (its own stream: never shifts loot or combat). */
  rng(): Rng;
  /** Game time in seconds (advances only while the game runs; the sandbox steps it too). */
  time(): number;
  /** Elapsed run time, continuous across Continue; optional for legacy hosts. */
  runTime?(): number;
  /** Stable room key of a real projection or boss; creatures, players and missing actors return null. */
  projectionRoom?(id: ActorId): string | null;
  /** Scratch numbers kept per practice (or synergy) for the whole run: shared by its copies, dropped
   *  when the last copy is lost. For timers and per-room caps. Never saved. */
  memory(): Record<string, number>;
  materialAt(x: number, y: number, z: number): number;
  damageBlock(x: number, y: number, z: number, amount: number, kind: DamageKind, source: string): boolean;
  /** Mend a damaged block by `amount` HP through the game's repair path (fires `blockRepair`). False when nothing was
   *  damaged there, so a hook can aim at every neighbour and only the damaged ones answer. */
  repairBlock(x: number, y: number, z: number, amount: number, source: string): boolean;
  explode(x: number, y: number, z: number, radius: number, damage: number, source: string, actorDamageMultiplier?: number): void;
  /** Detonate a symbolic cube through the player's bomb path, without consuming ammunition. */
  symbolicBomb?(x: number, y: number, z: number, radius: number, damage: number, actorDamageMultiplier: number, polarity: Polarity): void;
  /** Beings-only blast at the location and polarity of a landed player hit. */
  furyBlast?(x: number, y: number, z: number, polarity: Polarity): void;
  spawnDebris(material: number, x: number, y: number, z: number, vx: number, vy: number, vz: number): void;
  /** Show one of this item's `messages` (by id, in the player's language) as a toast. */
  toast(messageId: string, params?: Params): void;
  /** Run `fn` at the end of the frame (chain reactions). Owned by the item: dropped if it is lost. */
  defer(fn: () => void): void;
  /** Add stacks to THIS held copy of the item (its `stack`), clamped to `max`. Updates only the
   *  stat sheet, so it is safe inside an event. Returns the new count (0 when the item has no stacks). */
  addStack(n?: number): number;
  /** Current drink-stack count of this held copy (zero without one). */
  stackCount(): number;
  /** Whether an attack owner is a projection currently on the player's side. */
  isAlliedProjection?(owner: Owner): boolean;
  /** Heal the player by half-hearts (through the `heal` event). */
  heal(halfHearts: number, source?: string): void;
  /** Hurt the player by half-hearts (through `actorDamage`, owned by the player). */
  damagePlayer(halfHearts: number, source?: string): void;
  /** The player's actor id. */
  player(): ActorId;
  /** Is this owner the player? (Compare owners with this, never with raw ids.) */
  isPlayer(owner: Owner): boolean;
  /** Give keys, bombs or hearts (through `pickupCollect`). */
  collect(kind: PickupKind, amount: number): boolean;
  /** Counters; `hp` and `maxHp` in damage points (a heart is 8). */
  counts(): { keys: number; bombs: number; hp: number; maxHp: number };
  /** Drop a key, bomb or heart in the world. */
  spawnPickup(kind: PickupKind, x: number, y: number, z: number): void;
  /** Once per cleared room in the run, put live loose blocks back and retry its normal reward roll. */
  revisitClearedRoom?(room: number): void;
  /** A burst that hits every projection in a sphere. `wave` draws it as a ring that expands to the full radius
   *  (and shakes the view lightly): Discharge's landing. Without it, the burst is a flash at the point. */
  pulse(x: number, y: number, z: number, radius: number, damage: number, knock: number, color: number, source: string, wave?: boolean): void;
  arc(x: number, y: number, z: number, to: ActorId, damage: number, source: string, polarity: Polarity, branched?: boolean): void;
  /** Cosmetic arcs for a practice blast with no eligible targets. */
  insightFan?(x: number, y: number, z: number, radius: number, polarity: Polarity, branched?: boolean): void;
  nearestProjection(x: number, y: number, z: number, radius: number, except: readonly ActorId[], includeWoundedAllies?: boolean): { id: ActorId; x: number; y: number; z: number } | null;
  actorAt(id: ActorId): { x: number; y: number; z: number } | null;
  shove(id: ActorId, dx: number, dz: number, speed: number): void;
  freeze(id: ActorId, seconds: number): void;
  frighten(id: ActorId): void;
  igniteArea(x: number, y: number, z: number, radius: number): void;
  /** Place temporary fire on supported ground just outside a bomb blast. */
  igniteFireRing?(x: number, y: number, z: number, radius: number): void;
  /** For `seconds`, fire never hurts you within `radius` of (x, y, z): the fire of a blast of yours (Controlled Burn). */
  shieldFire(x: number, y: number, z: number, radius: number, seconds: number): void;
  /** Turn the connected cells of one fluid (`from`) into another (`to`), breadth-first in the room of (x, y, z), nearest
   *  first, up to `cap` cells. Levels and the falling bit stay; a source stays a source. Returns the cells converted; 0 when
   *  nothing was (not that fluid there, no room, or already one conversion this frame); -1 when a negative conversion into
   *  lava is refused because the player's body touches the section and no `lavaWalk` time is left. `source` names the practice. */
  convertFluid(x: number, y: number, z: number, from: 'water' | 'lava', to: 'water' | 'lava', cap: number, source: string): number;
  tempWater(x: number, y: number, z: number, seconds: number): boolean;
  launch(spec: IntentSpec, x: number, y: number, z: number, dx: number, dy: number, dz: number): void;
  intentsHere(): number;
  tagCube(cube: number, tag: string): void;
  /** Places one ordinary block of `material` in an empty cell of the player's current room (Affirmation). Returns false,
   *  and does nothing, when the cell is not empty room interior, a body is in it, or the material may not be copied. */
  placeBlock(x: number, y: number, z: number, material: number, source: string): boolean;
  /** Remove this copy of the item (the most recent one of its kind), once the current event has finished. */
  consumeSelf(): void;
  /** The player's feet. */
  playerFeet(): { x: number; y: number; z: number };
  /** The run's checkpoint (game/checkpoint.ts): where the player last knew themselves, or null. */
  checkpoint(): { x: number; y: number; z: number } | null;
  /** Sets the checkpoint to the free standing cell nearest to the feet position (x, y, z). */
  setCheckpoint(x: number, y: number, z: number): void;
  /** Moves the player to the free standing cell nearest to the feet position (x, y, z); velocity is zeroed and
   *  a door that would shut a room the player has just left is opened. */
  teleportPlayer(x: number, y: number, z: number): void;
  /** Invulnerable for `seconds` from now (never shorter than the window already running). */
  invulnerable(seconds: number): void;
  /** Starts a player status timer for `seconds` (a status the game reads: 'phase' is Lucid Dream). With `add`, the
   *  time is added to what is left; `cap` limits what is left. Shown on the HUD while it runs. */
  grantStatus(id: string, seconds: number, opts?: { add?: boolean; cap?: number }): void;
  /** A burst of `count` coloured particles at a point. */
  burst(x: number, y: number, z: number, color: number, count: number): void;
  /** The soft chime of a reveal. */
  chime(): void;
}

/** What the game gives the installer: like `ItemApi`, but a toast names the effect it comes from
 *  (the inventory binds it, so items only pass a message id), and `consumeSelf` is bound to the copy's id, and `addStack` to the copy. */
export type HostApi = Omit<ItemApi, 'copies' | 'toast' | 'consumeSelf' | 'addStack' | 'stackCount'> & {
  message(owner: ItemDef | SynergyDef, messageId: string, params?: Params): void;
  /** Removes one copy of an item by id (the inventory binds it to `consumeSelf`, deferred). */
  consumeCopy(itemId: string): void;
};

export type StatModSpec = { stat: StatName; layer: StatLayer; value: number };

/** Events that cover every actor: hooks on them must set `target`. */
export const ACTOR_EVENTS = ['actorDamage', 'contact', 'actorDeath'] as const satisfies readonly (keyof GameEvents)[];

/** One hook on one event. `id` lets a synergy suppress exactly this hook (see `Effect.suppress`). */
export interface HookSpec<K extends keyof GameEvents = keyof GameEvents> {
  event: K;
  id?: string;
  priority?: number;
  /** Install only the first copy; its API can query the total number of copies. */
  oncePerPractice?: boolean;
  /** Actor events (`actorDamage`, `contact`, `actorDeath`) cover every actor: say which ones this
   *  hook is for. The installer skips the others before calling `fn`. Required on those events. */
  target?: ActorKind | 'any';
  fn: (ctx: GameEvents[K] & EventCtx, api: ItemApi) => void;
}

/** Typed helper: `hook('kick', ctx => ...)` infers the payload type from the event name. */
export function hook<K extends keyof GameEvents>(
  event: K,
  fn: HookSpec<K>['fn'],
  opts: { id?: string; priority?: number; target?: ActorKind | 'any'; oncePerPractice?: boolean } = {},
): HookSpec<K> {
  return { event, fn, ...opts };
}

/** The modifiers a held copy contributes. The zero-based index follows acquisition order after a restore or loss. */
export function copyMods(e: Effect & { copyStatFalloff?: number }, index = 0): StatModSpec[] {
  if (e.copyStats) return e.copyStats[index] ?? (e.copyStatsRepeatLast ? e.copyStats.at(-1) : undefined) ?? [];
  if (e.copyStatFalloff === undefined || index === 0) return e.stats ?? [];
  const share = e.copyStatFalloff ** index;
  return (e.stats ?? []).map(m => m.layer === 'mul' ? ({ ...m, value: 1 + (m.value - 1) * share }) : m);
}

/** The part shared by items and synergies. */
export interface Effect {
  stats?: StatModSpec[];
  /** Stat modifiers per held copy, by the order the copies were gained: copy k adds `copyStats[k]`, and a copy past the
   *  list adds nothing. When set it replaces `stats` (the Triple Jump: the second copy adds one air jump, a third adds none). */
  copyStats?: StatModSpec[][];
  /** Keep granting the final entry beyond the explicit list (e.g. first copy +14%, all the others +7%). */
  copyStatsRepeatLast?: boolean;
  hooks?: HookSpec<any>[];
  /** Hooks to switch off while this is active, as "itemId.hookId". This is where exceptions live. */
  suppress?: string[];
  /** Replaces how the player casts (docs/architecture/WEAPONS.md). The highest priority among held
   *  items and active synergies wins (ties: the latest gained); items use 10, synergies 100. */
  weapon?: { id: WeaponId; priority: number };
}

/** 'sky' is the sky realm's gift pool, 'covenant' the Covenant's (the Mender's Thread, COVENANT.md), 'roots' the Roots'
 *  mastery table's (the Book of Secrets, REWARDS §4) and 'unlock' an achievement's (Walk Slowly: an achievement lays it by id
 *  at its place) and 'secret' a secret room's (Prescience: the deep desert's worm gives it on the dismount, #354): no pool
 *  draws from any of them at random (ItemPools leaves their items out); each item is handed out by id by its one source. */
export type PoolName = 'treasure' | 'boss' | 'vault' | 'sky' | 'covenant' | 'roots' | 'unlock' | 'secret';

/** A practice's rarity (issue #347): 'unique' is the fixed reward of one place (a secret room), 'special' one the owner
 *  marks special. Neither is ever offered by a chooser of practices. Absent for every ordinary practice. */
export type Rarity = 'special' | 'unique';

export interface ItemDef extends Effect {
  id: string;
  name: string;
  /** One line, shown on pickup: what the practice is about (its meaning, in the story's voice). */
  description: string;
  /** What it does in the game, plainly and with numbers ("Damage ×3, then +2"). Always shown
   *  next to the description so the player knows exactly what they got. */
  effect: string;
  copyEffects?: string[];
  /** A life lesson or quote that carries the practice into everyday life (2–3 lines).
   *  Shown as the first block in the inventory detail. Falls back to `description` if absent. */
  teaching?: string;
  /** Optional player-facing attribution, retained only when intentionally cited. */
  inspiredBy?: string;
  /** Keep the source in the catalogue, but omit it from the in-game practice cards. */
  hideVisibleCredit?: true;
  percentStats?: true;
  /** Optional run-long burden, never a discovery or a reward. */
  harmful?: true;
  /** A single companion scales one ordinary cast; distance is physical, not flight time. */
  companion?: { speed: number; force: number; distance: number };
  /** Pools it can drop from, with a weight in each. */
  pools: Partial<Record<PoolName, number>>;
  /** Enters normal runtime loot without changing already-versioned seeded pedestal and Roots assignments. */
  runtimeLootOnly?: boolean;
  /** Text the item shows while you hold it (`api.toast(id)`), in English; other languages
   *  translate it by id (docs/architecture/LOCALIZATION.md). Never pass a literal to toast. */
  messages?: Record<string, string>;
  /** Damage source labels this item passes to `explode`/`damagePlayer` besides its own id, so
   *  the death screen can name the practice ("volatile" → Symbolic Act). */
  causes?: string[];
  /** Labels other effects can query with `api.hasTag`. Include the item's path: 'body', 'mind',
   *  'emotion' or 'will' (three of a path give a state of being), plus mechanics ('blocks', 'explosive'…). */
  tags?: string[];
  /** Main colour (glow, particles, HUD accents). */
  color: number;
  /** Isaac-style quality, 0 (weak) to 4 (run-defining). Shown as stars. */
  quality: 0 | 1 | 2 | 3 | 4;
  /** Unique or special (issue #347): a unique practice lives only in its 'secret' pool and is handed out by its place. */
  rarity?: Rarity;
  /** Stacks by default (STACKING-DEFAULT, docs/design/not-built/practices/STACKING-DEFAULT.md): a held copy's stats,
   *  hooks and `onGain` install again for every copy, and the practice stays in the pools once taken. `false` marks a
   *  practice held at most once; use `isStackable` to read it (absent is stackable). */
  stackable?: boolean;
  /** Explicit pool/placement cap: 1 for a unique practice or >=2 for a stackable one. Drink progression is separate. */
  maxCopies?: number;
  /** Formerly stackable: Continue retains legitimately saved copies, but gains and new runs still enforce the cap. */
  preserveLegacyCopiesOnContinue?: boolean;
  /** Scale the bonus above ×1 for the nth extra copy by this factor to the nth power.
   *  Positive multiplicative bonuses decay; flat additive stats stay constant per copy. Same-practice increments add. */
  copyStatFalloff?: number;
  /** 12×12 legacy or 48×48 detailed pixel-art icon: rows of palette keys ('.' = transparent). */
  icon: ItemIcon;
  /** Stacks (docs/design/built/practices/STACKING.md): each held copy counts its own stacks; every
   *  stack adds the listed `add` value, or the percentage above 1 of a `mul` factor. Installed by the inventory. */
  stack?: { max: number; stats: StatModSpec[]; initial?: number; firstDouble?: boolean };
  /** One-shot effect when picked up (heal, spawn something…). Never re-run by rebuilds or restores. */
  /** `before` is the stat snapshot before the new copy; `api.stats()` is after its effects. */
  onGain?(api: ItemApi, before: Readonly<Stats>): void;
}

export const LEGACY_ITEM_ICON_SIZE = 12;
export const DETAILED_ITEM_ICON_SIZE = 48;

export interface ItemIcon {
  rows: string[];
  palette: Record<string, number>;
}

/** Whether a practice may be held as several copies (the engine default is yes: only `stackable: false` says no). */
export const isStackable = (d: Pick<ItemDef, 'stackable'>): boolean => d.stackable !== false;
export const copyLimit = (d: Pick<ItemDef, 'stackable' | 'maxCopies'>): number => isStackable(d) ? d.maxCopies ?? Infinity : 1;

/** A synergy requirement: an item id, or "at least `count` (default 1) items tagged `tag`". */
export type Req = string | { tag: string; count?: number };

export interface SynergyDef extends Effect {
  id: string;
  name: string;
  description: string;
  /** Like `ItemDef.messages`. */
  messages?: Record<string, string>;
  requires: Req[];
}

/** One held copy of an item. `uid` is stable for the life of the copy (sources, logs). `stacks` is
 *  how many stacks this copy has built up (always 0 for items without `stack`). */
export interface ItemInstance { uid: number; def: ItemDef; stacks: number }

export const defineItem = (d: ItemDef) => d;
export const defineSynergy = (d: SynergyDef) => d;

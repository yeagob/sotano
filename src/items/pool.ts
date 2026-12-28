// Item pools (docs/architecture/RNG.md §3.4).
//
// Pedestal items are part of the run's structure: at run start every treasure and vault room
// of every floor gets its item **reserved**, in (floor, room) order, from the `reserve` fork.
// Anything that draws an item later (chests, effects, the console) takes from what is neither
// reserved nor taken, on the runtime `loot` stream, so it can never change a pedestal.
// If a pool is exhausted, draws fall back to any unused item, then to any item at all: a
// pedestal is never empty.
//
// The held-practice reroll core (issue #345; reused by the shedding, chooser and duplication potions, #344, #346, #311):
// `rerollHeld` replaces ONE held copy by a fresh draw from a named pool on the caller's runtime stream (the potions pass
// `stream('loot')`). It never draws the same practice, never a practice that no pool draws, a rare one (`rarity`) or one
// handed out by id, and it never falls back to another pool: when nothing qualifies it returns null and changes nothing
// (the flask is kept). The copy leaves with its own stacks (`Inventory.loseCopy`) and goes back to the pools (`giveBack`,
// as a spirit fall does); the new practice is a fresh gain (`Inventory.gain`, so its `onGain` runs, then the pool rule of a
// pickup, `gained`). The caller does the feedback: the pickup banner, the Roots' pedestal reoffer and the `itemGained`
// event (`Game.showGain`).
// `lastRerollable` is the default pick: the most recently gained copy that can be rerolled.

import type { Rng } from '../core/rng';
import { favourBuild, type BuildFavour } from './build-luck';
import type { GainResult, Inventory } from './inventory';
import { isStackable, type ItemDef, type ItemInstance, type PoolName } from './types';

/** A sky gift (its only pool is 'sky', SKY.md §9): handed out by id, never drawn. */
export const isSkyGift = (item: ItemDef) => (item.pools.sky ?? 0) > 0;

/** A piece of the Covenant held as an item (its only pool is 'covenant', COVENANT.md): handed out by id by its one source,
 *  never drawn, and promised: no capture, toll or other rule takes it from the player (GIFTS.md, the promised trait). */
export const isPromised = (item: ItemDef) => (item.pools.covenant ?? 0) > 0;
export const isBoundToRun = (item: ItemDef) => !!(item.harmful || item.companion) || isPromised(item);

/** A gift of the Roots' mastery table (its only pool is 'roots', REWARDS §4): laid by id on its fixed pedestal from its
 *  level on (FIXED_PRACTICES), never drawn, so adding one moves no seed. */
export const isRootsGift = (item: ItemDef) => (item.pools.roots ?? 0) > 0;

/** An unlock (its only pool is 'unlock'): an achievement lays it by id at its place (Walk Slowly), never drawn, so adding
 *  one moves no seed. */
export const isUnlockGift = (item: ItemDef) => (item.pools.unlock ?? 0) > 0;

/** A secret room's fixed reward (its only pool is 'secret', issue #354): its place hands it out by id, never drawn, so
 *  adding one moves no seed. */
export const isSecretGift = (item: ItemDef) => (item.pools.secret ?? 0) > 0;

/** An item no pool draws: a sky gift, a promised piece, a gift of the Roots, an unlock or a secret room's reward. */
export const isHandedOut = (item: ItemDef) => isSkyGift(item) || isPromised(item) || isRootsGift(item) || isUnlockGift(item) || isSecretGift(item);

/** Can a held practice be rerolled (replaced by a draw, issue #345)? Not if it has a rarity, is handed out by id, or no pool draws it. */
export const isRerollable = (item: ItemDef) =>
  !item.rarity && !isHandedOut(item) && Object.values(item.pools).some(w => (w ?? 0) > 0);

/** The pools' play state, as a run save keeps it. */
export interface PoolState { taken: string[]; reserved: [string, string][]; reservedIds: string[] }

export class ItemPools {
  private weights = new Map<PoolName, Map<string, number>>();
  private reserved = new Map<string, string>();   // key (e.g. room id) → item id
  private reservedIds = new Set<string>();
  private taken = new Set<string>();
  /** Derived from held items, reconstructed after a save. Independent of laid pickups and reservations. */
  private atCopyLimit = new Set<string>();
  private all: string[];
  private seeded: string[];
  private runtimeLootOnly: ReadonlySet<string>;
  private quality = new Map<string, number>();
  /** Items with a rarity: a potion reroll never draws one (#343, #345). */
  private rare: ReadonlySet<string>;

  constructor(items: readonly ItemDef[]) {
    // Sky gifts and promised pieces are left out of everything built here, so the fallback to `all` can never hand one out.
    const drawable = items.filter(i => !isHandedOut(i));
    this.all = drawable.map(i => i.id);
    this.seeded = drawable.filter(i => !i.runtimeLootOnly).map(i => i.id);
    this.runtimeLootOnly = new Set(drawable.filter(i => i.runtimeLootOnly).map(i => i.id));
    this.rare = new Set(drawable.filter(i => i.rarity).map(i => i.id));
    for (const item of drawable) this.quality.set(item.id, item.quality);
    for (const item of drawable) {
      for (const [pool, weight] of Object.entries(item.pools) as [PoolName, number][]) {
        if (!weight) continue;
        if (!this.weights.has(pool)) this.weights.set(pool, new Map());
        this.weights.get(pool)!.set(item.id, weight);
      }
    }
  }

  /** Reserve one item per slot, in order, from a single fork (run start). `maxQuality` caps a slot
   *  (the tutorial floor holds only gentle practices); if nothing that gentle is left, the cap is
   *  dropped rather than leaving a pedestal empty. */
  reserve(slots: readonly { key: string; pool: PoolName; maxQuality?: number }[], rng: Rng) {
    if (!this.seeded.length) return;
    for (const s of slots) {
      const cap = s.maxQuality ?? Infinity;
      const free = (id: string) => !this.runtimeLootOnly.has(id) && !this.reservedIds.has(id) && !this.atCopyLimit.has(id);
      const gentle = (id: string) => free(id) && (this.quality.get(id) ?? 0) <= cap;
      const id = this.pick(s.pool, rng, this.seeded.some(gentle) ? gentle : free, this.seeded);
      if (!id) continue;
      this.reserved.set(s.key, id);
      this.reservedIds.add(id);
    }
  }

  /** The item reserved for a slot (falls back if the player already holds it). */
  reservedFor(key: string): string | undefined { return this.reserved.get(key); }

  /** A runtime draw: never a reserved or taken item; marks it taken. `band` keeps it to those qualities. */
  drawRuntime(pool: PoolName, rng: Rng, band?: readonly [number, number], favour?: BuildFavour): string {
    const inBand = (id: string) => !band || ((this.quality.get(id) ?? 0) >= band[0] && (this.quality.get(id) ?? 0) <= band[1]);
    const drawn = this.pick(pool, rng, id => !this.reservedIds.has(id) && !this.isTaken(id) && inBand(id));
    const id = favour && drawn && !this.isOut(drawn) ? favourBuild(drawn, favour, ids => this.sameStars(pool, drawn, ids)) : drawn;
    if (id) this.taken.add(id);
    return id;
  }

  private sameStars(pool: PoolName, drawn: string, ids: readonly string[]): string[] {
    const weights = this.weights.get(pool);
    return ids.filter(id => (weights?.get(id) ?? 0) > 0 && !this.isOut(id) && !this.rare.has(id) && this.quality.get(id) === this.quality.get(drawn));
  }

  /**
   * A uniform draw among `ids` (a branch's swap for a practice already held, #891), on the caller's stream: never a reserved,
   * taken or rare item. Marks it taken, as `drawRuntime` does. Undefined when none qualifies, and then no draw is made.
   */
  drawAmong(ids: readonly string[], rng: Rng): string | undefined {
    const free = ids.filter(id => this.all.includes(id) && !this.reservedIds.has(id) && !this.isTaken(id) && !this.rare.has(id));
    if (!free.length) return undefined;
    const id = free[Math.min(free.length - 1, Math.floor(rng.next() * free.length))];
    this.taken.add(id);
    return id;
  }

  /** The items one named pool can give a reroll: weighted, not reserved, taken, rare or in `avoid`. No other pool. */
  private rerollable(pool: PoolName, avoid: ReadonlySet<string>): [string, number][] {
    return [...(this.weights.get(pool) ?? new Map()).entries()].filter(([id, w]) =>
      w > 0 && !this.reservedIds.has(id) && !this.isTaken(id) && !this.rare.has(id) && !avoid.has(id));
  }

  /** Whether `drawFrom(pool, …, avoid)` would find an item (no draw is made). */
  canDrawFrom(pool: PoolName, avoid: ReadonlySet<string> = new Set()): boolean {
    return this.rerollable(pool, avoid).length > 0;
  }

  /**
   * A weighted draw from ONE named pool, on the caller's stream (one uniform draw), for the reroll core (issue #345). Unlike
   * `pick` it never falls back to another pool or to any item: undefined when nothing qualifies, and then no draw is made.
   * Marks the item taken, as `drawRuntime` does.
   */
  drawFrom(pool: PoolName, rng: Rng, avoid: ReadonlySet<string> = new Set()): string | undefined {
    const entries = this.rerollable(pool, avoid);
    const total = entries.reduce((s, [, w]) => s + w, 0);
    if (!entries.length || total <= 0) return undefined;
    let r = rng.next() * total;
    let id = entries[entries.length - 1][0];
    for (const [e, w] of entries) { r -= w; if (r < 0) { id = e; break; } }
    this.taken.add(id);
    return id;
  }

  /**
   * A draw for the Roots' practices (REWARDS §4-§5). Like `drawRuntime` it never takes a reserved item, a held one or one
   * in `avoid` (what the Roots already drew this run), and it stays in the band. Unlike `drawRuntime` it does NOT mark the
   * item taken: a later floor's chests and pedestals draw from the same pool at every mastery level, and a Roots practice
   * leaves that pool only when the player actually holds it (`remove`).
   */
  drawRoots(rng: Rng, band: readonly [number, number] | undefined, avoid: ReadonlySet<string>): string {
    const inBand = (id: string) => !band || ((this.quality.get(id) ?? 0) >= band[0] && (this.quality.get(id) ?? 0) <= band[1]);
    return this.pick('treasure', rng, id => !this.runtimeLootOnly.has(id) && !this.reservedIds.has(id) && !this.isTaken(id) && !avoid.has(id) && inBand(id), this.seeded);
  }

  /**
   * A fresh draw for a practice lying in a room (issue #343, the Fresh Eyes Tincture): one weighted pick from `pool`, then
   * treasure, on the caller's runtime stream. Never `from` (the practice it replaces), a reserved or taken item, or one with
   * a rarity. It does not mark the new item taken: the caller places it with `replaceLaid`. Null when nothing else is left.
   */
  drawAgain(pool: PoolName, rng: Rng, from: string): string | null {
    const ok = (id: string) => id !== from && !this.reservedIds.has(id) && !this.isTaken(id) && !this.rare.has(id);
    const u = rng.next();
    for (const p of [pool, 'treasure'] as PoolName[]) {
      const entries = [...(this.weights.get(p) ?? new Map()).entries()].filter(([id]) => ok(id));
      const total = entries.reduce((s, [, w]) => s + w, 0);
      if (!entries.length || total <= 0) continue;
      let r = u * total;
      for (const [id, w] of entries) { r -= w; if (r < 0) return id; }
      return entries[entries.length - 1][0];
    }
    return null;
  }

  /**
   * The practice `from` leaves the place it was laid for, and `to` (from `drawAgain`) takes its place (issue #343). A
   * reservation (a pedestal's practice) moves to `to`; a runtime draw (a chest's practice) goes back to the pool, and `to`
   * is taken, as a runtime draw is.
   */
  replaceLaid(from: string, to: string) {
    const key = [...this.reserved].find(([, id]) => id === from)?.[0];
    if (key !== undefined) {
      this.reserved.set(key, to);
      this.reservedIds.delete(from);
      this.reservedIds.add(to);
    } else {
      this.taken.delete(from);
      this.taken.add(to);
    }
  }

  /** The player got this item (from anywhere): it won't be drawn again at runtime. */
  remove(id: string) { this.taken.add(id); }

  /** Update the pickup pool state: a unique practice leaves; a stackable one stays unless at its explicit copy limit. */
  gained(item: ItemDef, copies = 1) {
    if (isStackable(item)) this.taken.delete(item.id);
    else this.remove(item.id);
    this.syncCopyCapacity(item, copies);
  }

  syncCopyCapacity(item: ItemDef, copies: number) {
    if (item.maxCopies === undefined) return;
    if (copies >= item.maxCopies) this.atCopyLimit.add(item.id);
    else this.atCopyLimit.delete(item.id);
  }

  /** On restore, apply the same pool rule as a normal gain for the number of copies actually held. */
  reconcileHeld(held: readonly ItemDef[]) {
    this.atCopyLimit.clear();
    const counts = new Map<string, { item: ItemDef; copies: number }>();
    for (const item of held) if (!item.harmful) counts.set(item.id, { item, copies: (counts.get(item.id)?.copies ?? 0) + 1 });
    for (const { item, copies } of counts.values()) this.gained(item, copies);
  }

  giveBack(id: string) {
    this.taken.delete(id);
    this.reservedIds.delete(id);
    for (const [key, item] of this.reserved) if (item === id) this.reserved.delete(key);
  }

  isTaken(id: string) { return this.taken.has(id) || this.atCopyLimit.has(id); }

  /** Whether a copy of this practice lies out in the world: a reservation (a pedestal's) or a taken one (issue #347). */
  isOut(id: string) { return this.isTaken(id) || this.reservedIds.has(id); }

  /** What play changed in the pools (RUN-SAVE §6.2): the items taken and the reservations still standing. */
  exportState(): PoolState {
    return { taken: [...this.taken], reserved: [...this.reserved], reservedIds: [...this.reservedIds] };
  }

  /** Puts saved pool state back over the regenerated pools (the resume of a run). */
  importState(s: PoolState) {
    this.taken = new Set(s.taken);
    this.reserved = new Map(s.reserved);
    this.reservedIds = new Set(s.reservedIds);
  }

  size(pool: PoolName) {
    return [...(this.weights.get(pool)?.keys() ?? [])].filter(id => !this.reservedIds.has(id) && !this.isTaken(id)).length;
  }

  /** Weighted pick (one uniform draw) from a pool, falling back to treasure, then any unused item, then anything. */
  private pick(pool: PoolName, rng: Rng, ok: (id: string) => boolean, all = this.all): string {
    const u = rng.next();
    for (const p of [pool, 'treasure'] as PoolName[]) {
      const entries = [...(this.weights.get(p) ?? new Map()).entries()].filter(([id]) => ok(id));
      const total = entries.reduce((s, [, w]) => s + w, 0);
      if (!entries.length || total <= 0) continue;
      let r = u * total;
      for (const [id, w] of entries) { r -= w; if (r < 0) return id; }
      return entries[entries.length - 1][0];
    }
    const unused = all.filter(ok);
    if (unused.length) return unused[Math.floor(u * unused.length)];
    const fallback = all.filter(id => !this.atCopyLimit.has(id));
    return fallback[Math.floor(u * fallback.length)];
  }
}

/** Which held copy a reroll replaces: its uid, and the named pool the new practice is drawn from. `avoid` lists more
 *  practice ids the new one may never be (the shedding draught passes every practice it lets go, issue #344). */
export interface RerollChoice { uid: number; pool: PoolName; avoid?: readonly string[] }
/** What a reroll did: the id that left, the id that came, and the fresh gain of the new copy. */
export interface RerollResult { removed: string; added: string; gain: GainResult }

/**
 * The held-practice reroll core (issue #345). Replaces the held copy `choice.uid` by a fresh draw from `choice.pool` on `rng`
 * (the caller's runtime stream, normally `stream('loot')`). The new practice is never the same one, is never rare, handed
 * out or undrawn, and never comes from another pool. Returns null, with nothing changed and no draw made, when the copy is
 * not held, cannot be rerolled (`isRerollable`) or the pool has nothing that qualifies.
 */
export function rerollHeld(inventory: Inventory, pools: ItemPools, choice: RerollChoice, rng: Rng): RerollResult | null {
  const copy = inventory.items.find(i => i.uid === choice.uid);
  if (!copy || !isRerollable(copy.def)) return null;
  const avoid = new Set([copy.def.id, ...(choice.avoid ?? [])]);
  if (!pools.canDrawFrom(choice.pool, avoid)) return null;
  const added = pools.drawFrom(choice.pool, rng, avoid);
  if (added === undefined) return null;
  inventory.loseCopy(copy.uid);
  pools.giveBack(copy.def.id);
  if (copy.def.maxCopies !== undefined) pools.syncCopyCapacity(copy.def, inventory.copyCount(copy.def.id));
  const gain = inventory.gain(added);
  if (!gain) return null;
  // the pool rule of a pickup (STACKING-DEFAULT): a stackable practice stays in the pools, any other leaves them
  pools.gained(gain.instance.def, gain.instance.def.maxCopies === undefined ? undefined : inventory.copyCount(gain.instance.def.id));
  return { removed: copy.def.id, added, gain };
}

/** The copy a reroll from `pool` changes by default: the most recently gained held copy that can be rerolled and has a draw
 *  left in `pool` (the Reconsidering Tincture's pick). Undefined when none. */
export function lastRerollable(inventory: Inventory, pools: ItemPools, pool: PoolName): ItemInstance | undefined {
  const held = inventory.items;
  for (let i = held.length - 1; i >= 0; i--) {
    const copy = held[i];
    if (isRerollable(copy.def) && pools.canDrawFrom(pool, new Set([copy.def.id]))) return copy;
  }
  return undefined;
}

/** The ids of every held copy that can be rerolled: no new practice may be one of them, so a copy let go never comes back
 *  in the same draw (issue #344). */
const rerollableIds = (inventory: Inventory): string[] => [...new Set(inventory.items.filter(c => isRerollable(c.def)).map(c => c.def.id))];

/** Whether at least one held copy can be replaced by a draw from `pool` (the refusal test of the shedding draught, #344). */
export function canRerollAny(inventory: Inventory, pools: ItemPools, pool: PoolName): boolean {
  const ids = rerollableIds(inventory);
  return ids.length > 0 && pools.canDrawFrom(pool, new Set(ids));
}

/**
 * Every held copy that can be rerolled is replaced, one copy at a time, by the core (`rerollHeld`) with a draw from `pool` on
 * `rng` (issue #344, the Shedding Draught). The copies that cannot be rerolled stay. No new practice is one that is let go
 * in this call. The held count is unchanged by a replacement; a copy the pool has nothing for is kept (nothing is made up).
 */
export function rerollEachHeld(inventory: Inventory, pools: ItemPools, pool: PoolName, rng: Rng): RerollResult[] {
  const copies = inventory.items.filter(c => isRerollable(c.def));
  const avoid = rerollableIds(inventory);
  const done: RerollResult[] = [];
  for (const copy of copies) {
    const r = rerollHeld(inventory, pools, { uid: copy.uid, pool, avoid }, rng);
    if (r) done.push(r);
  }
  return done;
}

/**
 * The practice ids the held-practice chooser may offer (issue #346; the Twinning and Reflecting potions reuse it, #311): each
 * held practice that can be rerolled from `pool`, once, the most recently gained copy first. Empty when none qualifies.
 */
export function rerollChoices(inventory: Inventory, pools: ItemPools, pool: PoolName): string[] {
  const ids: string[] = [];
  for (let i = inventory.items.length - 1; i >= 0; i--) {
    const { def } = inventory.items[i];
    if (!ids.includes(def.id) && isRerollable(def) && pools.canDrawFrom(pool, new Set([def.id]))) ids.push(def.id);
  }
  return ids;
}

/**
 * The Discernment Elixir's reroll (issue #346): the held practice `id` is replaced by one draw from `pool`, through the core
 * (`rerollHeld`, on its most recently gained copy). Its other copies are let go too, each with its own stacks, so all of them
 * become one copy of the new practice. Null, with nothing changed, when the core refuses.
 */
export function rerollPractice(inventory: Inventory, pools: ItemPools, id: string, pool: PoolName, rng: Rng): RerollResult | null {
  const copies = inventory.items.filter(c => c.def.id === id);
  const last = copies[copies.length - 1];
  if (!last) return null;
  const r = rerollHeld(inventory, pools, { uid: last.uid, pool }, rng);
  if (!r) return null;
  for (const copy of copies.slice(0, -1)) inventory.loseCopy(copy.uid);
  return r;
}

/** The highest quality the Elixir of Choice offers: tier 3 (owner decision, 2026-12-11; the register says quality 0 to 3) (issue #347). */
export const CHOICE_MAX_QUALITY = 3;

/**
 * The practices the Elixir of Choice may hand out (issue #347), by id, the lowest quality first (content order inside one
 * quality). Every practice of the treasure pool up to `maxQuality`, except: a rarity (`isRerollable`), a practice no pool
 * draws (`isHandedOut`), and a practice that does not stack (`stackable: false`) which is held or lies out in the world. A
 * stackable practice is always listed: a second copy is a stack. Empty when none qualifies. Draws nothing: the player picks.
 */
export function choiceOffers(items: readonly ItemDef[], inventory: Inventory, pools: ItemPools, maxQuality = CHOICE_MAX_QUALITY): string[] {
  const held = new Set(inventory.items.map(c => c.def.id));
  return items
    .filter(item => isRerollable(item) && (item.pools.treasure ?? 0) > 0 && item.quality <= maxQuality
      && (item.maxCopies === undefined || inventory.canGainCopy(item)) && (isStackable(item) || (!held.has(item.id) && !pools.isOut(item.id))))
    .sort((a, b) => a.quality - b.quality)
    .map(item => item.id);
}

/**
 * The Elixir of Choice's gain (issue #347): one copy of the chosen practice `id` is gained through `Inventory.gain`, and the
 * pool rule of a pickup applies (`gained`). Null, with nothing changed, when the practice is not in the catalogue or the
 * inventory refuses it. The caller does the feedback (`Game.showGain`).
 */
export function gainChosen(inventory: Inventory, pools: ItemPools, id: string): GainResult | null {
  const gain = inventory.gain(id);
  if (!gain) return null;
  pools.gained(gain.instance.def, gain.instance.def.maxCopies === undefined ? undefined : inventory.copyCount(gain.instance.def.id));
  return gain;
}

/**
 * A practice a potion may duplicate (issue #311, the Twinning and Reflecting draughts): stackable (`stackable: false` says no),
 * without a rarity, handed out by no id, and drawn by a pool. A duplicate is one more copy through `Inventory.gain`; it draws
 * nothing, so no pool moves.
 */
export const isDuplicable = (item: ItemDef) =>
  isStackable(item) && !item.rarity && !isHandedOut(item) && Object.values(item.pools).some(w => (w ?? 0) > 0);

/** The Mender's promised Thread may only be copied by Twinning after it is already held (owner, Dec 2026).
 * Reflecting and all draws continue to use isDuplicable and cannot copy an uncollected promise. */
const canTwinHeld = (item: ItemDef) => isDuplicable(item) ||
  (item.id === 'menders-thread' && isStackable(item) && isPromised(item));

/**
 * The practice ids the Twinning Draught's chooser may offer (issue #311): each held practice that can be duplicated, once, the
 * most recently gained copy first (so the last practice taken is first). Empty when none qualifies.
 */
export function duplicateChoices(inventory: Inventory): string[] {
  const ids: string[] = [];
  for (let i = inventory.items.length - 1; i >= 0; i--) {
    const { def } = inventory.items[i];
    if (!ids.includes(def.id) && canTwinHeld(def) && (def.maxCopies === undefined || inventory.canGainCopy(def))) ids.push(def.id);
  }
  return ids;
}

/**
 * One more copy of the held practice `id` (issue #311, the Twinning Draught). Null, with nothing changed, when no held copy of
 * `id` can be duplicated. The copy leaves no pool: the practice is held already, so the pools are as they were.
 */
export function duplicatePractice(inventory: Inventory, id: string): GainResult | null {
  const held = inventory.items.find(c => c.def.id === id);
  if (!held || !canTwinHeld(held.def) || (held.def.maxCopies !== undefined && !inventory.canGainCopy(held.def))) return null;
  return inventory.gain(id);
}

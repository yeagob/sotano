// Item pools (docs/architecture/RNG.md §3.4).
//
// Pedestal items are part of the run's structure: at run start every treasure and vault room
// of every floor gets its item **reserved**, in (floor, room) order, from the `reserve` fork.
// Anything that draws an item later (chests, effects, the console) takes from what is neither
// reserved nor taken, on the runtime `loot` stream, so it can never change a pedestal.
// If a pool is exhausted, draws fall back to any unused item, then to any item at all: a
// pedestal is never empty.

import type { Rng } from '../core/rng';
import { isStackable, type ItemDef, type PoolName } from './types';

/** A sky gift (its only pool is 'sky', SKY.md §9): handed out by id, never drawn. */
export const isSkyGift = (item: ItemDef) => (item.pools.sky ?? 0) > 0;

/** A piece of the Covenant held as an item (its only pool is 'covenant', COVENANT.md): handed out by id by its one source,
 *  never drawn, and promised: no capture, toll or other rule takes it from the player (GIFTS.md, the promised trait). */
export const isPromised = (item: ItemDef) => (item.pools.covenant ?? 0) > 0;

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

/** The pools' play state, as a run save keeps it. */
export interface PoolState { taken: string[]; reserved: [string, string][]; reservedIds: string[] }

export class ItemPools {
  private weights = new Map<PoolName, Map<string, number>>();
  private reserved = new Map<string, string>();   // key (e.g. room id) → item id
  private reservedIds = new Set<string>();
  private taken = new Set<string>();
  private all: string[];
  private seeded: string[];
  private runtimeLootOnly: ReadonlySet<string>;
  private quality = new Map<string, number>();
  /** Practices with a rarity (issue #347): a potion's redraw of a lying practice never offers one (issue #343). */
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
      const free = (id: string) => !this.runtimeLootOnly.has(id) && !this.reservedIds.has(id);
      const gentle = (id: string) => free(id) && (this.quality.get(id) ?? 0) <= cap;
      const id = this.pick(s.pool, rng, this.seeded.some(gentle) ? gentle : free, this.seeded);
      this.reserved.set(s.key, id);
      this.reservedIds.add(id);
    }
  }

  /** The item reserved for a slot (falls back if the player already holds it). */
  reservedFor(key: string): string | undefined { return this.reserved.get(key); }

  /** A runtime draw: never a reserved or taken item; marks it taken. `band` keeps it to those qualities. */
  drawRuntime(pool: PoolName, rng: Rng, band?: readonly [number, number]): string {
    const inBand = (id: string) => !band || ((this.quality.get(id) ?? 0) >= band[0] && (this.quality.get(id) ?? 0) <= band[1]);
    const id = this.pick(pool, rng, id => !this.reservedIds.has(id) && !this.taken.has(id) && inBand(id));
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
    return this.pick('treasure', rng, id => !this.runtimeLootOnly.has(id) && !this.reservedIds.has(id) && !this.taken.has(id) && !avoid.has(id) && inBand(id), this.seeded);
  }

  /**
   * A fresh draw for a practice lying in a room (issue #343, the Fresh Eyes Tincture): one weighted pick from `pool`, then
   * treasure, on the caller's runtime stream. Never `from` (the practice it replaces), a reserved or taken item, or one with
   * a rarity. It does not mark the new item taken: the caller places it with `replaceLaid`. Null when nothing else is left.
   */
  drawAgain(pool: PoolName, rng: Rng, from: string): string | null {
    const ok = (id: string) => id !== from && !this.reservedIds.has(id) && !this.taken.has(id) && !this.rare.has(id);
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

  /** The player picked this practice up. A single practice leaves the pools (`remove`). A stackable one stays in them
   *  (STACKING-DEFAULT, the pool rule): it is no longer out in the world, so a chest, or a pedestal's fallback, may give
   *  it again. */
  gained(item: ItemDef) {
    if (isStackable(item)) this.taken.delete(item.id);
    else this.remove(item.id);
  }

  /** A restored run: a stackable practice that is held is not taken. Saves from before stacking by default kept it
   *  taken when it was gained, and this puts it back in the pools. */
  reconcileHeld(held: readonly ItemDef[]) {
    for (const item of held) if (isStackable(item)) this.taken.delete(item.id);
  }

  giveBack(id: string) {
    this.taken.delete(id);
    this.reservedIds.delete(id);
    for (const [key, item] of this.reserved) if (item === id) this.reserved.delete(key);
  }

  isTaken(id: string) { return this.taken.has(id); }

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
    return [...(this.weights.get(pool)?.keys() ?? [])].filter(id => !this.reservedIds.has(id) && !this.taken.has(id)).length;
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
    return unused.length ? unused[Math.floor(u * unused.length)] : all[Math.floor(u * all.length)];
  }
}

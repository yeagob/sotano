// The items you hold, and the single place where their effects get installed.
//
// `rebuild()` is the whole trick: whenever the item list changes it removes every effect it
// installed and reinstalls from scratch, in acquisition order — items first, then the
// synergies that are now active, skipping any hook a synergy suppresses. There is no
// incremental state to get wrong, and an exception between two items is one entry in
// content/synergies.ts. Effects from other sources (rooms, curses…) on the same StatSheet
// and bus are left alone: only our own sources are removed.
//
// Stacks (ItemDef.stack) are the one exception to "rebuild everything": a copy's stat modifiers
// live under their own source (`item:<uid>:stack`), so `addStack` can change them alone, inside
// an event, without reinstalling any hook.

import { isChakra, KUNDALINI_ITEM } from '../content/chakras';
import { Rng } from '../core/rng';
import { StatSheet, diffStats, type StatMod, type Stats } from '../core/stats';
import type { GameBus, WeaponId } from '../game/events';
import { copyMods, copyLimit, isStackable, type HostApi, type ItemApi, type ItemDef, type ItemInstance, type Req, type SynergyDef } from './types';
import type { Params } from '../i18n';

export interface GainResult {
  instance: ItemInstance;
  changes: ReturnType<typeof diffStats>;
  newSynergies: SynergyDef[];
}

/** One saved item: a plain id (no stacks, the format of every save so far) or an id with its stacks. */
export type SavedItem = string | { id: string; stacks: number };

export class Inventory {
  private held: ItemInstance[] = [];
  private installed = new Set<string>();
  private active: SynergyDef[] = [];
  private nextUid = 1;
  private activeWeapon: WeaponId = 'intent';

  constructor(
    private catalog: ReadonlyMap<string, ItemDef>,
    private synergies: readonly SynergyDef[],
    readonly stats: StatSheet,
    private bus: () => GameBus,
    private api: () => HostApi,
    /** The RNG for one held copy of an item: `fork('item', id, copyIndex)` in the game. */
    private rngFor: (id: string, copy: number) => Rng = (id, copy) => new Rng(id.length * 7919 + copy),
    /** Retired items (paused, #997): gained never, but a saved copy restores here, inert. Not in `catalog`. */
    private retired: ReadonlyMap<string, ItemDef> = new Map(),
    /** Profile-owned synergies still use the same installed source as live prerequisites. */
    private hasProfileSynergy: (id: string) => boolean = () => false,
  ) {}

  /** Per-copy RNGs, kept across rebuilds so a pickup doesn't replay another item's rolls. */
  private rngs = new Map<string, Rng>();

  private itemRng(id: string, copy: number) {
    const k = `${id}#${copy}`;
    let r = this.rngs.get(k);
    if (!r) { r = this.rngFor(id, copy); this.rngs.set(k, r); }
    return r;
  }

  /** Scratch memory per practice or synergy id, shared by its copies (ItemApi.memory). Dropped in `rebuild`
   *  once no installed effect owns it. */
  private memories = new Map<string, Record<string, number>>();

  private memoryOf(owner: string): Record<string, number> {
    let m = this.memories.get(owner);
    if (!m) { m = {}; this.memories.set(owner, m); }
    return m;
  }

  /** Every practice's scratch memory (RUN-SAVE open question 5: kept within a run, never between runs). */
  memoryState(): Record<string, Record<string, number>> {
    const out: Record<string, Record<string, number>> = {};
    for (const [k, m] of this.memories) out[k] = { ...m };
    return out;
  }

  /** Puts saved scratch memory back after `restore` (the resume of a run): only owners still held keep theirs. */
  restoreMemory(saved: Readonly<Record<string, Readonly<Record<string, number>>>>) {
    for (const [k, m] of Object.entries(saved)) Object.assign(this.memoryOf(k), m);
    this.rebuild();
  }

  /** The scratch memory of a held practice, read by the game (the Kairos charge). Empty when it is not held. */
  memoryFor(itemId: string): Record<string, number> {
    return this.held.some(i => i.def.id === itemId) ? this.memoryOf(itemId) : {};
  }

  /** Shows one of a held practice's own `messages` as a toast, for the game to speak through it. */
  say(itemId: string, messageId: string, params?: Params): boolean {
    const it = this.held.find(i => i.def.id === itemId);
    if (!it) return false;
    this.api().message(it.def, messageId, params);
    return true;
  }

  private escort?: ItemDef;
  get companion() { return this.escort; }
  get items(): readonly ItemInstance[] { return this.held; }
  get synergiesActive(): readonly SynergyDef[] { return this.active; }
  /** How the player casts now: resolved on every rebuild (docs/architecture/WEAPONS.md §1). */
  get weapon(): WeaponId { return this.activeWeapon; }
  has(id: string) { return this.held.some(i => i.def.id === id); }
  copyCount(id: string) { return this.held.reduce((n, it) => n + Number(it.def.id === id), 0); }
  canGainCopy(def: ItemDef) { const limit = copyLimit(def); return limit === Infinity || this.copyCount(def.id) < limit; }
  countTag(tag: string) {
    // The Serpent has a primary path in the catalogue/editor, but grants one slot in every chakra.
    if (!isChakra(tag)) return this.held.filter(i => !i.def.harmful && i.def.tags?.includes(tag)).length;
    return this.held.filter(i => i.def.id !== KUNDALINI_ITEM && !i.def.harmful && i.def.tags?.includes(tag)).length + Number(this.has(KUNDALINI_ITEM));
  }
  /** Effective current sheet if all held copies of this practice were absent. This is read-only:
   * neither the live sheet, inventory nor hooks/RNGs are mutated. External runtime modifiers stay fixed. */
  statsWithoutPractice(id: string): Stats | null {
    return this.has(id) ? this.statsWithCopies(id, 0) : null;
  }

  /** Effective current sheet with exactly `n` copies of a practice (the copy preview, issue #950). Held copies past
   *  `n` are left out; missing copies are added as the next copies would be gained (their own copy modifiers, stacks at
   *  their start). Synergies follow the counterfactual set. Read-only, like `statsWithoutPractice`. Null when the
   *  practice is unknown or `n` is over its copy limit. */
  statsWithCopies(id: string, n: number): Stats | null {
    const def = this.catalog.get(id) ?? this.held.find(it => it.def.id === id)?.def;
    if (!def || n < 0 || n > copyLimit(def)) return null;
    const mine = this.held.filter(it => it.def.id === id);
    const dropped = new Set(mine.slice(n));
    const added = Math.max(0, n - mine.length);
    const defs = [...this.held.filter(it => !dropped.has(it)).map(it => it.def), ...Array.from({ length: added }, () => def)];
    const has = (itemId: string) => defs.some(d => d.id === itemId);
    const countTag = (tag: string) => {
      if (!isChakra(tag)) return defs.filter(d => !d.harmful && d.tags?.includes(tag)).length;
      return defs.filter(d => d.id !== KUNDALINI_ITEM && !d.harmful && d.tags?.includes(tag)).length + Number(has(KUNDALINI_ITEM));
    };
    const without = new Set<string>();
    for (const it of dropped) { without.add(`item:${it.uid}`); without.add(`item:${it.uid}:stack`); }
    const extra: StatMod[] = [];
    for (let k = 0; k < added; k++) {
      const index = mine.length + k, source = `preview:${id}:${index}`;
      for (const m of copyMods(def, index)) extra.push({ ...m, source, family: id });
      const stacks = def.stack?.initial ?? 0;
      for (const m of stacks > 0 ? def.stack!.stats : []) {
        extra.push({ stat: m.stat, layer: m.layer, value: m.layer === 'mul' ? 1 + (m.value - 1) * stacks : m.value * stacks, source: `${source}:stack` });
      }
    }
    const activeNow = new Set(this.active.map(s => s.id));
    for (const synergy of this.synergies) {
      const would = this.hasProfileSynergy(synergy.id) || synergy.requires.every(req => typeof req === 'string' ? has(req) : countTag(req.tag) >= (req.count ?? 1));
      if (activeNow.has(synergy.id) && !would) without.add(`syn:${synergy.id}`);
      if (!activeNow.has(synergy.id) && would) for (const m of copyMods(synergy, 0)) extra.push({ ...m, source: `preview:syn:${synergy.id}` });
    }
    return this.stats.counterfactual(without, extra);
  }

  hasTag(tag: string) { return this.countTag(tag) > 0; }

  meets(r: Req) { return typeof r === 'string' ? this.has(r) : this.countTag(r.tag) >= (r.count ?? 1); }

  gain(id: string): GainResult | null {
    const def = this.catalog.get(id);
    if (!def) { console.warn(`[items] unknown item "${id}"`); return null; }
    if (!this.canGainCopy(def)) return null;
    if (def.harmful && this.held.some(i => i.def.harmful)) return null;
    if (def.companion && this.escort && this.escort.quality >= def.quality) return null;
    const before: Stats = { ...this.stats.all };
    if (def.companion) this.held = this.held.filter(i => !i.def.companion);
    const wasActive = new Set(this.active.map(s => s.id));
    const instance: ItemInstance = { uid: this.nextUid++, def, stacks: def.stack?.initial ?? 0 };
    this.held.push(instance);
    this.rebuild();
    const copy = this.held.filter(h => h.def.id === id).length - 1;
    def.onGain?.(this.scoped(def, `item:${instance.uid}`, this.itemRng(id, copy), instance), before);
    return {
      instance,
      changes: diffStats(before, this.stats.all),
      newSynergies: this.active.filter(s => !wasActive.has(s.id)),
    };
  }

  /** Loses one copy (the most recent) of an item. */
  lose(id: string): boolean {
    const i = this.held.map(h => h.def.id).lastIndexOf(id);
    if (i < 0 || this.held[i].def.harmful) return false;
    this.held.splice(i, 1);
    this.rebuild();
    return true;
  }

  /** Loses one exact held copy, by its uid, with its own stacks (the held-practice reroll core, pool.ts `rerollHeld`).
   *  `lose` takes the most recent copy of an id instead. */
  loseCopy(uid: number): boolean {
    const i = this.held.findIndex(h => h.uid === uid);
    if (i < 0 || this.held[i].def.harmful) return false;
    this.held.splice(i, 1);
    this.rebuild();
    return true;
  }

  /** Item ids in acquisition order; a copy with stacks is saved as `{ id, stacks }`. */
  serialize(newRun = false): SavedItem[] {
    return this.held.filter(i => !newRun || !i.def.harmful).map(i => (i.stacks > 0 ? { id: i.def.id, stacks: i.stacks } : i.def.id));
  }

  /** Restores from saved items. Does not run `onGain` (those effects already happened). A retired item stays held. */
  restore(saved: readonly SavedItem[], continuing = false) {
    this.held = [];
    this.rngs.clear();
    for (const s of saved) {
      const id = typeof s === 'string' ? s : s.id;
      const def = this.catalog.get(id) ?? this.retired.get(id);
      if (!def) { console.warn(`[items] restore: unknown item "${id}" skipped`); continue; }
      if (def.harmful && this.held.some(i => i.def.harmful)) continue;
      if (def.companion) {
        if (this.held.some(i => i.def.companion && i.def.quality >= def.quality)) continue;
        this.held = this.held.filter(i => !i.def.companion);
      }
      const raw = typeof s === 'string' ? 0 : Math.floor(s.stacks);
      const stacks = Math.min(def.stack?.max ?? 0, Math.max(def.stack?.initial ?? 0, Number.isFinite(raw) ? raw : 0));
      const preserveLegacy = continuing && def.preserveLegacyCopiesOnContinue === true;
      const existing = isStackable(def) || preserveLegacy ? undefined : this.held.find(copy => copy.def.id === id);
      if (existing) {
        // Legacy copies of a now-unique practice may record the same drinks. Keep the highest tier, without double-counting.
        existing.stacks = Math.max(existing.stacks, stacks);
        continue;
      }
      if (preserveLegacy || this.canGainCopy(def)) this.held.push({ uid: this.nextUid++, def, stacks });
    }
    this.rebuild();
  }

  /** Remove and reinstall every effect we own. Call after any change to items, or on a new bus. */
  rebuild() {
    this.escort = this.held.find(i => i.def.companion)?.def;
    const bus = this.bus();
    // one pass per list for all of our sources (removing them one by one was quadratic in the items held)
    bus.offSources(this.installed);
    this.stats.removeSources(this.installed);
    this.installed.clear();

    this.active = this.synergies.filter(s => this.hasProfileSynergy(s.id) || s.requires.every(r => this.meets(r)));
    const suppressed = new Set(this.active.flatMap(s => s.suppress ?? []));

    const copies = new Map<string, number>();
    for (const it of this.held) {
      const copy = copies.get(it.def.id) ?? 0;
      copies.set(it.def.id, copy + 1);
      this.install(`item:${it.uid}`, it.def.id, it.def, suppressed, this.itemRng(it.def.id, copy), it, copy);
      this.installStacks(it);
    }
    for (const s of this.active) this.install(`syn:${s.id}`, s.id, s, suppressed, this.itemRng(`syn:${s.id}`, 0));
    // scratch memory lives while any copy (or synergy) that owns it is held
    const owners = new Set([...this.held.map(h => h.def.id), ...this.active.map(s => s.id)]);
    for (const k of [...this.memories.keys()]) if (!owners.has(k)) this.memories.delete(k);

    // the active weapon: highest priority wins, ties go to the latest gained (synergies come last)
    let best: { id: WeaponId; priority: number } | null = null;
    for (const e of [...this.held.map(h => h.def), ...this.active]) {
      if (e.weapon && (!best || e.weapon.priority >= best.priority)) best = e.weapon;
    }
    this.activeWeapon = best?.id ?? 'intent';
  }

  /** The API one held copy (or a synergy) sees: its toasts name it, its deferred calls belong to its source, and
   *  `consumeSelf` removes one copy of its item once the current event has finished (never inside the emit). */
  private scoped(owner: ItemDef | SynergyDef, source: string, rng: Rng, copy?: ItemInstance): ItemApi {
    const bus = this.bus();
    const { message, consumeCopy, ...host } = this.api();
    return {
      ...host,
      toast: (id, params) => message(owner, id, params),
      defer: fn => bus.defer(fn, source),
      rng: () => rng,
      consumeSelf: () => bus.defer(() => consumeCopy(owner.id), source),
      memory: () => this.memoryOf(owner.id),
      copies: () => this.held.reduce((n, it) => n + Number(it.def.id === owner.id), 0),
      addStack: n => (copy ? this.addStack(copy, n) : 0),
      stackCount: () => copy?.stacks ?? 0,
    };
  }

  /** Adds stacks to one held copy. Only its stat modifiers change: no hook is reinstalled, so it
   *  is safe inside an emit. Returns the copy's new count (0 for an item without stacks). */
  addStack(copy: ItemInstance, n = 1): number {
    const stack = copy.def.stack;
    if (!stack || !this.held.includes(copy)) return 0;
    const add = Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
    copy.stacks = Math.min(stack.max, copy.stacks + add);
    this.installStacks(copy);
    return copy.stacks;
  }

  /** The copy's stack modifiers: each stat times its stacks, under the copy's own stack source. */
  private installStacks(copy: ItemInstance) {
    const source = `item:${copy.uid}:stack`;
    this.stats.removeSource(source);
    if (!copy.def.stack || copy.stacks <= 0) return;
    for (const m of copy.def.stack.stats) {
      // The matching step is repeated in percentage points, not compounded per meal/potion.
      const steps = copy.stacks + (copy.def.stack.firstDouble ? 1 : 0);
      const value = m.layer === 'mul' ? 1 + (m.value - 1) * steps : m.value * steps;
      this.stats.add({ stat: m.stat, layer: m.layer, value, source });
    }
    this.installed.add(source);
  }

  private install(source: string, ownerId: string, e: ItemDef | SynergyDef, suppressed: Set<string>, rng: Rng, copy?: ItemInstance, index = 0) {
    const bus = this.bus();
    const api = this.scoped(e, source, rng, copy);
    // a held copy of a practice names the practice, so its copies' multipliers stack as steps (computeStats)
    const family = copy ? ownerId : undefined;
    for (const m of copyMods(e, index)) this.stats.add({ ...m, source, family });
    for (const h of e.hooks ?? []) {
      if (h.oncePerPractice && copy && index > 0) continue;
      if (h.id && suppressed.has(`${ownerId}.${h.id}`)) continue;
      const only = h.target && h.target !== 'any' ? h.target : null;
      bus.on(h.event, {
        priority: h.priority ?? 50, source, id: h.id ? `${ownerId}.${h.id}` : ownerId,
        // actor events: skip actors this hook isn't for (see HookSpec.target)
        fn: only ? ctx => { if ((ctx as { targetKind?: string }).targetKind === only) h.fn(ctx, api); } : ctx => h.fn(ctx, api),
      });
    }
    this.installed.add(source);
  }
}

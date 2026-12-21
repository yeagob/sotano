import { describe, expect, it, vi } from 'vitest';
import { ACHIEVEMENTS } from '../src/content/achievements';
import { CHAKRA_LOOK, CHAKRA_THRESHOLD, CHAKRAS, CHAKRAS_ALL_ACHIEVEMENT, KUNDALINI_ITEM, chakraAchievementId, chakraOf, chakrasActiveComplete, chakrasComplete, chakrasOf, chakrasRevealed, chakraSynergyId } from '../src/content/chakras';
import { ITEM_BY_ID, ITEMS } from '../src/content/items';
import { PALETTE } from '../src/content/palette';
import { SYNERGIES } from '../src/content/synergies';
import { Rng } from '../src/core/rng';
import { BASE_STATS, StatSheet } from '../src/core/stats';
import { createBus, type GameBus } from '../src/game/events';
import { Game } from '../src/game/game';
import { Hud } from '../src/game/hud';
import { InventoryPanels } from '../src/game/inventory-panels';
import { setLocale } from '../src/i18n';

vi.hoisted(() => {
  const g = globalThis as { matchMedia?: unknown };
  g.matchMedia ??= () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined });
});

import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';
import { AchievementKeeper } from '../src/game/achievement-keeper';
import { mastery } from '../src/game/achievements';
import { loadMeta } from '../src/game/meta';
import { Inventory } from '../src/items/inventory';
import { ItemPools } from '../src/items/pool';
import type { HostApi } from '../src/items/types';
import { validateCatalogue, validateItem } from '../src/items/validate';
import { CHAKRA_FIGURE, CHAKRA_WALL, chakraMarks, chakraWallBlocks, chakraWallMount, chakraWallPx } from '../src/render/chakra-wall';
import { pageStoneMount, panelMount } from '../src/render/panel-layout';

function inventory(hasProfileSynergy?: (id: string) => boolean) {
  const bus: GameBus = createBus();
  const stats = new StatSheet();
  const api = {
    bus, stats: () => stats.all, defer: (fn: () => void) => bus.defer(fn), heal: () => {}, collect: () => true,
    damagePlayer: () => {}, rng: () => new Rng(1), message: () => {}, has: (id: string) => inv.has(id), toast: () => {},
  } as unknown as HostApi;
  const inv = new Inventory(ITEM_BY_ID, SYNERGIES, stats, () => bus, () => api, undefined, undefined, hasProfileSynergy);
  return { inv, stats, bus };
}

const quiet = (c: string) => ITEMS.filter(d => chakraOf(d) === c && !d.onGain && !d.weapon && d.id !== KUNDALINI_ITEM);

function persistedInventory(initial: Record<string, number> = {}) {
  let profile = JSON.stringify({ v: 3, achievements: initial, counts: {} });
  const store = { read: () => profile, write: (raw: string) => { profile = raw; } };
  const meta = loadMeta(store);
  const keeper = new AchievementKeeper(meta, store);
  const g = Object.assign(Object.create(Game.prototype), { keeper, meta, showCompletion() {} }) as Game;
  const { inv, stats, bus } = inventory(id => (g as unknown as { hasProfileChakraPower(id: string): boolean }).hasProfileChakraPower(id));
  Object.assign(g, { inventory: inv, bus });
  inv.restore([]);
  return { g, inv, stats, bus, keeper, store };
}


describe('optional practice credit', () => {
  it('accepts absent and empty credit without weakening other validation', () => {
    const example = ITEMS[0]!;
    expect(validateItem({ ...example, inspiredBy: undefined })).toEqual([]);
    expect(validateItem({ ...example, inspiredBy: '' })).toEqual([]);
    expect(validateItem({ ...example, name: '', inspiredBy: undefined })).toEqual(expect.arrayContaining([expect.stringContaining('missing name')]));
  });
});

describe('the seven chakras (#362)', () => {
  it('are seven, in order from root to crown, each with its own glyph and colour token', () => {
    expect(CHAKRAS).toEqual(['root', 'sacral', 'solar', 'heart', 'throat', 'brow', 'crown']);
    const glyphs = CHAKRAS.map(c => CHAKRA_LOOK[c].glyph);
    expect(new Set(glyphs).size).toBe(7);
    const bases = CHAKRAS.map(c => CHAKRA_LOOK[c].base);
    expect(new Set(bases).size).toBe(7);
    for (const c of CHAKRAS) for (const t of [CHAKRA_LOOK[c].base, CHAKRA_LOOK[c].glow, CHAKRA_LOOK[c].dark]) expect(PALETTE[t], `${c} ${t}`).toBeDefined();
  });

  it('every practice belongs to exactly one chakra, and the validator refuses none or two', () => {
    for (const d of ITEMS) expect(chakrasOf(d), d.id).toHaveLength(1);
    expect(validateCatalogue(ITEMS, SYNERGIES)).toEqual([]);
    const base = ITEM_BY_ID.get('gratitude')!;
    expect(validateItem({ ...base, tags: ['heart', 'root'] }).some(e => e.includes('exactly one chakra'))).toBe(true);
    expect(validateItem({ ...base, tags: ['emotion'] }).some(e => e.includes('exactly one chakra'))).toBe(true);
  });

  it('puts every practice on one of the seven paths, and every path can be opened', () => {
    const counts = CHAKRAS.map(c => ITEMS.filter(d => chakraOf(d) === c).length);
    expect(counts.reduce((a, b) => a + b, 0)).toBe(ITEMS.length);
    for (const c of CHAKRAS) {
      const drawn = ITEMS.filter(d => chakraOf(d) === c && d.id !== KUNDALINI_ITEM);
      expect(drawn.length).toBeGreaterThanOrEqual(CHAKRA_THRESHOLD);
    }
  });

  it('keeps the Crown miracles, including Channel Creativity, and the passive wall climb in Root', () => {
    const miracles = ITEMS.filter(d => d.tags?.includes('milagros')).map(d => d.id);
    expect(miracles.sort()).toEqual(['drlauncher', 'kairos', 'like-water', 'luciddream', 'solvecoagula', 'wall-slide']);
    for (const id of miracles) expect(chakraOf(ITEM_BY_ID.get(id)!), id).toBe(id === 'wall-slide' ? 'root' : 'crown');
  });

  it('has one synergy per chakra that needs four practices of it, and no state of being is left', () => {
    expect(CHAKRA_THRESHOLD).toBe(4);
    for (const c of CHAKRAS) {
      const s = SYNERGIES.find(x => x.id === chakraSynergyId(c));
      expect(s, c).toBeDefined();
      expect(s!.requires).toEqual([{ tag: c, count: 4 }]);
    }
    for (const old of ['embodied', 'lucid', 'open_hearted', 'resolute', 'transcendent']) expect(SYNERGIES.some(s => s.id === old)).toBe(false);
  });

  it('opens a chakra with the fourth practice, not the third', () => {
    for (const c of CHAKRAS) {
      const ids = quiet(c).slice(0, 4).map(d => d.id);
      expect(ids, c).toHaveLength(4);
      const { inv } = inventory();
      for (const id of ids.slice(0, 3)) inv.gain(id);
      expect(inv.synergiesActive.some(s => s.id === chakraSynergyId(c)), `${c} with three`).toBe(false);
      const r = inv.gain(ids[3])!;
      expect(r.newSynergies.map(s => s.id), `${c} with four`).toContain(chakraSynergyId(c));
    }
  });

  it('has seven achievements, one per chakra, and the all-seven achievement that waits for the seven', () => {
    for (const c of CHAKRAS) expect(ACHIEVEMENTS.find(d => d.id === chakraAchievementId(c))).toEqual({ id: `chakra.${c}`, on: 'synergyOn', where: { synergy: `chakra_${c}` } });
    expect(ACHIEVEMENTS.find(d => d.id === CHAKRAS_ALL_ACHIEVEMENT)).toEqual({ id: 'chakra.all', on: 'chakrasAll' });
    const six = new Set(CHAKRAS.slice(0, 6).map(chakraAchievementId));
    expect(chakrasComplete(id => six.has(id))).toBe(false);
    expect(chakrasComplete(id => six.has(id) || id === 'chakra.crown')).toBe(true);
  });

  it('names every chakra and its achievements in English and Spanish', () => {
    for (const cat of [EN, ES]) {
      const m = cat.messages as Record<string, string>;
      for (const c of CHAKRAS) for (const k of [`chakra.${c}`, `achievement.chakra.${c}.name`, `achievement.chakra.${c}.desc`]) expect(m[k], k).toBeTruthy();
      for (const k of ['achievement.chakra.all.name', 'achievement.chakra.all.desc', 'inv.chakras']) expect(m[k], k).toBeTruthy();
    }
    for (const c of CHAKRAS) expect(ES.content.synergies[chakraSynergyId(c)]?.name, c).toBeTruthy();
  });
});

describe('the Kundalini Serpent (#362)', () => {
  const def = ITEM_BY_ID.get(KUNDALINI_ITEM)!;

  it('is a valid practice of the root, handed out by the all-seven moment only: no pool draws it', () => {
    expect(validateItem(def)).toEqual([]);
    expect(chakraOf(def)).toBe('root');
    expect(Object.keys(def.pools)).toEqual(['unlock']);
    const pools = new ItemPools(ITEMS);
    const rng = new Rng(7);
    for (let i = 0; i < 300; i++) for (const p of ['treasure', 'boss', 'vault'] as const) expect(pools.drawRuntime(p, rng)).not.toBe(KUNDALINI_ITEM);
  });

  it('raises every stat it touches, and only raises', () => {
    const { inv, stats } = inventory();
    inv.gain(KUNDALINI_ITEM);
    for (const m of def.stats!) {
      expect(m.layer === 'mul' ? m.value > 1 : m.value > 0, m.stat).toBe(true);
      if (m.layer === 'mul' && BASE_STATS[m.stat] === 0) expect(stats.all[m.stat], m.stat).toBe(0);
      else expect(stats.all[m.stat], m.stat).toBeGreaterThan(BASE_STATS[m.stat]);
    }
    const touched = new Set(def.stats!.map(m => m.stat));
    for (const s of ['damage', 'fireRate', 'shotSpeed', 'range', 'mining', 'moveSpeed', 'jump', 'luck', 'maxHearts'] as const) expect(touched.has(s), s).toBe(true);
  });

  it('has its words and teaching in Spanish', () => {
    expect(ES.content.items[KUNDALINI_ITEM]?.name).toBe('Serpiente Kundalini');
    const m = ES.messages as Record<string, string>;
    expect(m['teach.kundalini.quote']).toBeTruthy();
    expect(m['teach.kundalini.lesson']).toBeTruthy();
  });
});

describe('Platinum chakra progress (#881)', () => {
  const loadout = [KUNDALINI_ITEM, ...CHAKRAS.flatMap(c => quiet(c).slice(0, 3).map(d => d.id))];

  it('counts Kundalini only once toward each of the seven, while leaving its editorial path unchanged', () => {
    const { inv } = inventory();
    inv.gain(KUNDALINI_ITEM);
    inv.gain(KUNDALINI_ITEM);
    for (const c of CHAKRAS) expect(inv.countTag(c), c).toBe(1);
    expect(inv.synergiesActive).toEqual([]);
    expect(chakraOf(ITEM_BY_ID.get(KUNDALINI_ITEM)!)).toBe('root');
  });

  it('needs three more of each path with the Serpent and restores the seven actual buffs on Continue', () => {
    const { inv } = inventory();
    inv.restore(loadout.slice(0, -1));
    expect(chakrasActiveComplete(inv.synergiesActive)).toBe(false);
    const last = loadout.at(-1)!;
    expect(inv.gain(last)?.newSynergies.map(s => s.id)).toContain('chakra_crown');
    expect(chakrasActiveComplete(inv.synergiesActive)).toBe(true);
    const restored = inventory();
    restored.inv.restore(inv.serialize());
    expect(restored.stats.all).toEqual(inv.stats.all);
    expect(chakrasActiveComplete(restored.inv.synergiesActive)).toBe(true);
    restored.inv.lose(KUNDALINI_ITEM);
    expect(restored.inv.synergiesActive.filter(s => s.id.startsWith('chakra_'))).toEqual([]);
    expect(chakrasActiveComplete(restored.inv.synergiesActive)).toBe(false);
    restored.inv.restore([]);
    expect(restored.stats.all).toEqual(BASE_STATS);
  });

  it('renders saved discoveries as active and keeps just those powers after an inventory reset', () => {
    const { g, inv, stats } = persistedInventory({ 'chakra.root': 1234, 'chakra.heart': 1234 });
    const inventoryPanels = new InventoryPanels();
    const hud = Object.assign(Object.create(Hud.prototype), { inventoryPanels }) as {
      chakraTree(g: Game, active: ReadonlySet<string>, discovered: Game['discoveredChakras']): string;
    };
    const tree = () => hud.chakraTree(g, new Set(inv.synergiesActive.map(s => s.id)), g.discoveredChakras);
    inventoryPanels.observeChakras(g.discoveredChakras.size > 0);
    expect(g.discoveredChakras).toEqual(new Set(['root', 'heart']));
    expect(stats.all.moveSpeed).toBeCloseTo(BASE_STATS.moveSpeed * 1.15);
    expect(stats.all.kick).toBeCloseTo(BASE_STATS.kick * 1.3);
    expect(stats.all.luck).toBeCloseTo(BASE_STATS.luck + 2);
    expect(stats.all.jump).toBe(BASE_STATS.jump);
    setLocale('es');
    try {
      expect(tree()).toContain('<details open>');
      expect(tree().match(/class="on"/g)).toHaveLength(2);
      expect(tree()).not.toContain('Descubierto');
    } finally { setLocale('en'); }
    const ids = quiet('root').slice(0, 4).map(d => d.id);
    inv.restore(ids);
    expect(inv.synergiesActive.map(s => s.id)).toEqual(['chakra_root', 'chakra_heart']);
    const justThree = persistedInventory({ 'chakra.root': 1234, 'chakra.heart': 1234 });
    justThree.inv.restore(ids.slice(0, 3));
    expect(inv.statsWithoutPractice(ids[3])).toEqual(justThree.stats.all);
    inv.lose(ids[3]);
    expect(stats.all).toEqual(justThree.stats.all);
    inv.restore([]);
    expect(stats.all.moveSpeed).toBeCloseTo(BASE_STATS.moveSpeed * 1.15);
    expect(inv.serialize()).toEqual([]);
  });

  it('keeps new powers after losing their fourth practice and writes only the existing achievement', () => {
    const { inv, stats, keeper, store } = persistedInventory();
    const ids = quiet('sacral').slice(0, 4).map(d => d.id);
    for (const id of ids.slice(0, 3)) inv.gain(id);
    expect(inv.synergiesActive).toEqual([]);
    const gain = inv.gain(ids[3])!;
    for (const s of gain.newSynergies) keeper.track('synergyOn', { synergy: s.id }, 5678);
    expect(keeper.unlocked('chakra.sacral')).toBe(true);
    expect(inv.synergiesActive.map(s => s.id)).toContain('chakra_sacral');
    inv.lose(ids[3]);
    expect(inv.synergiesActive.map(s => s.id)).toContain('chakra_sacral');
    inv.restore([]);
    expect(stats.all.jump).toBeCloseTo(BASE_STATS.jump * 1.15);
    expect(stats.all.fireRate).toBeCloseTo(BASE_STATS.fireRate * 1.15);
    const reloaded = loadMeta(store);
    expect(reloaded.achievements['chakra.sacral']).toBe(5678);
  });

  it('does not lend the profile powers to a sandbox, another profile, or a reset profile', () => {
    const { g, inv, keeper, stats } = persistedInventory({ 'chakra.root': 1234, 'chakra.heart': 1234, 'synergy.hearth': 1234, 'state.embodied': 1234 });
    expect(inv.synergiesActive.map(s => s.id)).toEqual(['chakra_root', 'chakra_heart']);
    expect(persistedInventory().inv.synergiesActive).toEqual([]);
    keeper.live = false;
    inv.restore([]);
    expect(inv.synergiesActive).toEqual([]);
    expect(stats.all).toEqual(BASE_STATS);
    keeper.live = true;
    inv.restore([]);
    expect(inv.synergiesActive).toHaveLength(2);
    expect(g.forgetRoots()).toBe(true);
    expect(inv.synergiesActive).toEqual([]);
    expect(stats.all).toEqual(BASE_STATS);
  });
});

describe('the chakra map on the start room\'s back wall (#362)', () => {
  it('hangs on the north wall, east of the page number and clear of the north panel, inside the wall', () => {
    const m = chakraWallMount(100, 10, 200);
    const stone = pageStoneMount(100, 10, 200);
    const panel = panelMount('roots-hall', 'north', 100, 10, 200);
    expect(m.z).toBeCloseTo(200.02, 9);
    expect(m.rotY).toBe(0);
    expect(m.x - m.w / 2).toBeGreaterThan(stone.x + stone.w / 2);
    expect(m.x - m.w / 2).toBeGreaterThan(panel.x + panel.w / 2);
    expect(m.x + m.w / 2).toBeLessThan(100 + 13);
    expect(m.y - m.h / 2).toBeGreaterThan(10 + 1);
    expect(m.y + m.h / 2).toBeLessThan(10 + 5);
    for (const [x, y, z] of chakraWallBlocks(100, 10, 200)) {
      expect(z).toBe(199);
      expect(x).toBeGreaterThanOrEqual(107);
      expect(x).toBeLessThanOrEqual(112);
      expect(y).toBeGreaterThanOrEqual(11);
      expect(y).toBeLessThanOrEqual(14);
    }
  });

  it('marks the seven chakras on one spine, crown at the top and root at the bottom', () => {
    const { w, h } = chakraWallPx();
    expect(w / h).toBeCloseTo((CHAKRA_WALL.x1 - CHAKRA_WALL.x0) / (CHAKRA_WALL.y1 - CHAKRA_WALL.y0), 2);
    const marks = chakraMarks(w, h);
    expect(marks.map(m => m.chakra)).toEqual(['crown', 'brow', 'throat', 'heart', 'solar', 'sacral', 'root']);
    for (let i = 1; i < marks.length; i++) expect(marks[i].y).toBeGreaterThan(marks[i - 1].y);
    expect(new Set(marks.map(m => m.x)).size).toBe(1);
  });

  it('sits each chakra on its own place of the lowered body: the crown just above the head, the third eye in it, the root kept low', () => {
    const { w, h } = chakraWallPx();
    const at = Object.fromEntries(chakraMarks(w, h).map(m => [m.chakra, m.y / h]));
    const order = [...CHAKRAS].reverse();
    expect(order).toEqual(['crown', 'brow', 'throat', 'heart', 'solar', 'sacral', 'root']);
    for (let i = 1; i < order.length; i++) expect(at[order[i]]).toBeGreaterThan(at[order[i - 1]]);
    expect(at.crown).toBeLessThan(at.brow);
    const head = CHAKRA_FIGURE.head + CHAKRA_FIGURE.drop, r = CHAKRA_FIGURE.headR, dot = 0.032;
    expect(at.crown + dot).toBeLessThan(head - r);
    expect(Math.abs(at.brow - head)).toBeLessThan(r);
    expect(at.throat).toBeGreaterThan(head + r);
    expect(CHAKRA_FIGURE.drop).toBeGreaterThan(0.08);
    expect(at.root).toBeLessThanOrEqual(0.8);
  });

  it('reveals one chakra for each chakra achievement, none before the first and all seven at the end', () => {
    const saved = (ids: string[]) => (id: string) => ids.includes(id);
    expect(chakrasRevealed(saved([])).size).toBe(0);
    expect([...chakrasRevealed(saved(['chakra.heart', 'state.embodied']))]).toEqual(['heart']);
    expect([...chakrasRevealed(saved(['chakra.heart', 'chakra.root']))]).toEqual(['root', 'heart']);
    expect(chakrasRevealed(saved([...CHAKRAS.map(chakraAchievementId), CHAKRAS_ALL_ACHIEVEMENT])).size).toBe(7);
  });
});

describe('a save from before the seven paths (#362)', () => {
  const old = JSON.stringify({
    v: 3, staircase: false, roots: { page: 4 },
    achievements: { 'state.embodied': 1, 'state.lucid': 2, 'state.open-hearted': 3, 'state.resolute': 4, 'state.transcendent': 5, 'brew.first': 6 },
    counts: { 'blocks.placed': 12 },
  });

  it('loads without error, keeps the rest of the save, and its old state achievements no longer count toward mastery', () => {
    let written = '';
    const meta = loadMeta({ read: () => old, write: s => { written = s; } });
    expect(meta.readOnly).toBeFalsy();
    expect(meta.roots.page).toBe(4);
    expect(meta.counts['blocks.placed']).toBe(12);
    expect(mastery(meta)).toBe(1);
    expect(chakrasRevealed(id => id in meta.achievements).size).toBe(0);
    expect(chakrasComplete(id => id in meta.achievements)).toBe(false);
    expect(written).toBe('');
  });
});

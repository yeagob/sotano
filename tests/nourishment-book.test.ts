import { afterEach, describe, expect, it } from 'vitest';
import { ITEM_BY_ID, ITEMS } from '../src/content/items';
import { NOURISHMENT_ITEM } from '../src/content/items/art-of-nourishment';
import { POTION_IDS, POTIONS } from '../src/content/potions';
import { VEGAN_RECIPES } from '../src/content/recipes';
import { Rng } from '../src/core/rng';
import { AchievementKeeper } from '../src/game/achievement-keeper';
import { loadMeta, type MetaStore } from '../src/game/meta';
import { neighboringRecipeTab, recipeKeyTarget } from '../src/game/recipe-navigation';
import { recipeBook, recipeBookHtml } from '../src/game/recipe-book';
import { setLocale } from '../src/i18n';
import { itemText } from '../src/i18n/content';
import { isHandedOut, ItemPools } from '../src/items/pool';
import { validateItem } from '../src/items/validate';
import { drawnChips, textOnlyIngredients } from './helpers/book-drawn';

const item = ITEM_BY_ID.get(NOURISHMENT_ITEM)!;
const neither = { recipes: false, nourishment: false };
const rootsOnly = { recipes: true, nourishment: false };
const nourishmentOnly = { recipes: false, nourishment: true };
const both = { recipes: true, nourishment: true };

afterEach(() => setLocale('en'));

describe('The Art of Nourishment', () => {
  it('is a normal treasure pool practice, not the existing Nourishment practice or a fixed/unlock gift', () => {
    expect(item.id).not.toBe('nourishment');
    expect(item.pools).toEqual({ treasure: 1 });
    expect(isHandedOut(item)).toBe(false);
    expect(validateItem(item)).toEqual([]);
    expect(item.stats ?? []).toHaveLength(0);
    const draws = new ItemPools(ITEMS);
    const rng = new Rng(1234);
    const seen = new Set(ITEMS.map(() => draws.drawRuntime('treasure', rng)));
    expect(seen).toContain(NOURISHMENT_ITEM);
  });

  it('keeps already-versioned seed reservations and Roots rewards unchanged', () => {
    const current = new ItemPools(ITEMS);
    const old = new ItemPools(ITEMS.filter(i => i.id !== NOURISHMENT_ITEM));
    const slots = Array.from({ length: 60 }, (_, i) => ({ key: String(i), pool: 'treasure' as const }));
    current.reserve(slots, new Rng(11));
    old.reserve(slots, new Rng(11));
    expect(current.exportState()).toEqual(old.exportState());
    expect(current.drawRoots(new Rng(11), [1, 3], new Set())).toBe(old.drawRoots(new Rng(11), [1, 3], new Set()));
    const saved = old.exportState();
    const continued = new ItemPools(ITEMS);
    continued.importState(saved);
    expect(continued.exportState()).toEqual(saved);
  });

  it('stores the first acquisition in the existing profile and old profiles do not start with the book', () => {
    let save: string | null = null;
    const store: MetaStore = { read: () => save, write: data => { save = data; } };
    const game = new AchievementKeeper(loadMeta(store), store);
    game.recordFirst('practices', 'stoic');
    const old = new AchievementKeeper(loadMeta(store), store);
    expect(old.discoveredPractice(NOURISHMENT_ITEM)).toBe(false);
    old.live = false;
    expect(old.recordFirst('practices', NOURISHMENT_ITEM)).toBe(false);
    old.live = true;
    expect(old.recordFirst('practices', NOURISHMENT_ITEM)).toBe(true);
    expect(old.recordFirst('practices', NOURISHMENT_ITEM)).toBe(false);
    const restored = new AchievementKeeper(loadMeta(store), store);
    expect(restored.discoveredPractice('stoic')).toBe(true);
    expect(restored.discoveredPractice(NOURISHMENT_ITEM)).toBe(true);
    expect(restored.level).toBe(0);
  });

  it('opens only an available book and uses horizontal navigation only when both are available', () => {
    expect(recipeKeyTarget(neither, false, 'menu')).toBeNull();
    expect(recipeKeyTarget(rootsOnly, false, 'menu')).toBe('recipes');
    expect(recipeKeyTarget(nourishmentOnly, false, 'menu')).toBe('nourishment');
    expect(recipeKeyTarget(both, false, 'menu')).toBe('recipes');
    expect(recipeKeyTarget(nourishmentOnly, true, 'nourishment')).toBe('close');
    expect(recipeKeyTarget(both, true, 'recipes')).toBe('close');
    expect(neighboringRecipeTab(nourishmentOnly, 'nourishment', -1)).toBeNull();
    expect(neighboringRecipeTab(both, 'recipes', 1)).toBe('nourishment');
    expect(neighboringRecipeTab(both, 'nourishment', -1)).toBe('recipes');
  });

  it('shows all current potion routes from the plant/mineral table in both languages', () => {
    const model = recipeBook('plant-mineral');
    expect(model.potions.map(p => p.potion).sort()).toEqual(POTION_IDS.filter(id => !POTIONS[id].meal).sort());
    expect(model.potions.flatMap(p => p.ways)).toHaveLength(VEGAN_RECIPES.length);
    for (const p of model.potions) {
      expect(p.ways.length, p.potion).toBeGreaterThan(0);
      for (const way of p.ways) expect(way.kind === 'recipe' && way.ingredients.every(g => g.kind === 'materials'), p.potion).toBe(true);
    }
    for (const [lang, title] of [['en', 'The Art of Nourishment'], ['es', 'El arte de nutrirte']] as const) {
      setLocale(lang);
      expect(itemText(item).name).toBe(title);
      const html = recipeBookHtml(model, { flask: id => 'flask:' + id, material: id => 'material:' + id, part: id => 'part:' + id }, 'touch', { nourishmentIcon: 'book:icon' });
      expect(html).toContain('<h2>' + title + '</h2>');
      expect(html).toContain('src="book:icon"');
      expect(html).toContain('src="material:');
      expect(html).not.toContain('data-part=');
      // the vegan route follows the same rule: every material of every way is drawn with its icon (issue #358)
      expect(textOnlyIngredients(html), lang).toEqual([]);
      expect(drawnChips(html), lang).toBe(VEGAN_RECIPES.reduce((n, r) => n + r.slots.length, 0));
      expect(html).not.toContain('data-chapter="meals"');
      expect(html).not.toContain('data-chapter="offerings"');
    }
  });
});

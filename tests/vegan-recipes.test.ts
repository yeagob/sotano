import { describe, expect, it } from 'vitest';
import { MAT, MATERIALS } from '../src/content/materials';
import { DRINK_IDS } from '../src/content/potions';
import { ECHO, ICE, VEGAN_RECIPES, resolve, topMatches } from '../src/content/recipes';
import { recipeBook } from '../src/game/recipe-book';
import { ECHO_ITEMS } from '../src/content/echo';
import { brew, feed, newAlembic, HIT_GAP, tick } from '../src/game/alembic';
import { createBus } from '../src/game/events';
import { setLocale } from '../src/i18n';
import { materialName } from '../src/i18n/content';
import { recipeBookHtml } from '../src/game/recipe-book';

describe('plant and mineral recipes', () => {
  it('covers every drink exactly once, with valid harvestable materials and no ties', () => {
    expect(VEGAN_RECIPES.map(r => r.potion).sort()).toEqual([...DRINK_IDS].sort());
    const keys = new Set<string>();
    for (const recipe of VEGAN_RECIPES) {
      const bulb = recipe.slots.map(slot => {
        expect('materials' in slot).toBe(true);
        if (!('materials' in slot)) throw Error('part in plant recipe');
        expect(slot.materials).toHaveLength(1);
        const material = MATERIALS[slot.materials[0]];
        expect(Number.isFinite(material.hp)).toBe(true);
        expect(material.id).not.toBe(ICE);
        return material.id;
      });
      const key = [...bulb].sort((a,b) => a-b).join(',');
      expect(keys.has(key), key).toBe(false); keys.add(key);
      for (const order of [bulb, [...bulb].reverse()]) {
        expect(topMatches(order)).toHaveLength(1);
        const lab = newAlembic();
        order.forEach(material => expect(feed(lab, material)).toBe('fed'));
        expect(brew(lab, 'negative', createBus(), 0, 0, 0)).toEqual({ result: 'needs-positive', flask: null });
        expect(lab.bulb).toEqual(order);
        tick(lab, HIT_GAP);
        expect(brew(lab, 'positive', createBus(), 0, 0, 0).flask).toEqual(resolve(order));
        expect(lab.bulb).toEqual([]);
        const f = resolve(order);
        expect(f.potion).toBe(recipe.potion);
        if (f.potion === ECHO) expect(ECHO_ITEMS.some(item => item.id === f.echo)).toBe(true);
        expect(resolve([...order, MAT.ice]).potion).toBe(recipe.potion);
      }
      const page = recipeBook('plant-mineral').potions.find(p => p.potion === recipe.potion)!;
      expect(page.ways.some(w => w.kind === 'recipe' && w.ingredients.length === bulb.length
        && w.ingredients.every((g, i) => g.kind === 'materials' && g.materials[0] === bulb[i]))).toBe(true);
    }
  });
  it('renders every ingredient in both languages', () => {
    for (const language of ['en', 'es'] as const) {
      setLocale(language);
      const html = recipeBookHtml(recipeBook('plant-mineral'), { flask: id => id, material: id => String(id) }, 'keyboard');
      for (const r of VEGAN_RECIPES) for (const s of r.slots) if ('materials' in s) {
        expect(html).toContain(materialName(s.materials[0]));
      }
    }
    setLocale('en');
  });
});

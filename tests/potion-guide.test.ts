import { describe, expect, it } from 'vitest';
import { loadBook, readingBook } from '../src/content/book';
import { ACHIEVEMENT_GUIDE_START, POTION_GUIDE_START } from '../src/content/book/practice-guide';
import { POTION_GUIDE_PAGES, potionGuideIcon, potionGuideRecipes, potionPages } from '../src/content/book/potion-guide';
import { DRINK_IDS } from '../src/content/potions';
import { RECIPES, VEGAN_RECIPES, matches } from '../src/content/recipes';
import { potionRecipePages } from '../src/content/recipe-ways';
import { RootsBook, rootsLayout } from '../src/game/roots-book';

describe('the generated potion guide', () => {
  it('uses the normal reading book and puts every drink exactly once before achievements, excluding meals', () => {
    expect(DRINK_IDS).toHaveLength(37);
    for (const lang of ['en', 'es'] as const) {
      const reading = readingBook(loadBook(lang));
      const pages = potionPages(lang);
      expect(pages).toHaveLength(2);
      expect(reading.pages[POTION_GUIDE_START - 2].id).toMatch(/^practices-/);
      expect(reading.pages.slice(POTION_GUIDE_START - 1, ACHIEVEMENT_GUIDE_START - 1)).toEqual(pages);
      expect(reading.pages[ACHIEVEMENT_GUIDE_START - 1].id).toBe('achievements-1');
      const panels = pages.flatMap(page => Object.values(page.panels).flatMap(slot => Object.values(slot ?? {})));
      expect(panels.map(p => p.layout === 'plate' && p.potion)).toEqual(DRINK_IDS);
    }
  });

  it('draws both real routes with legal example specimens and localized name/source constraints', () => {
    for (const id of DRINK_IDS) {
      expect(potionRecipePages('beings').some(page => page.potion === id)).toBe(true);
      for (const lang of ['en', 'es'] as const) {
        const [vegan, beings] = potionGuideRecipes(lang, id);
        const exact = RECIPES.find(r => r.potion === id);
        const plant = VEGAN_RECIPES.find(r => r.potion === id)!;
        expect(vegan.text, id).not.toContain('No recipe');
        expect(matches(plant, vegan.icons.map(c => c.material!)), id).toBe(true);
        if (exact) expect(matches(exact, beings.icons.map(c => c.material ?? c.part!)), id).toBe(true);
        expect(beings.text, id).not.toMatch(/\{\w+\}|recipes\./);
      }
    }
    const spring = potionGuideRecipes('es', 'spring-tonic')[1];
    const ember = potionGuideRecipes('es', 'ember-tonic')[1];
    expect(spring.text).toContain('corazón de un ser de la familia Materia');
    expect(ember.text).toContain('corazón de un ser de la familia Ímpetu');
    expect(potionGuideIcon(spring.icons[0])?.icon).not.toBe(potionGuideIcon(ember.icons[0])?.icon);
    expect(potionGuideRecipes('es', 'clear-infusion')[1].text).toContain('Partes de tipos de seres distintos.');
  });

  it('keeps old achievement, practice and literary cursors on the same content after inserting potions', () => {
    const layout = rootsLayout();
    const old = new RootsBook({ pages: 82, current: 82, guidePages: 10, priorGuidePages: 5, practiceGuideFirst: true, layout });
    const next = new RootsBook({ pages: 82, current: 82, guidePages: 10 + POTION_GUIDE_PAGES, priorGuidePages: 5, practiceGuideFirst: true, layout });
    const lap = [...layout.ring.slice(1), layout.ring[0]];
    const start = old.exportState();
    for (const [anchor, displayed] of [[7, ACHIEVEMENT_GUIDE_START], [12, 7], [17, ACHIEVEMENT_GUIDE_START + 5]]) {
      next.importState({ ...start, shown: anchor, painted: [[layout.start, anchor]] });
      expect(next.shown).toBe(displayed);
      expect(next.wallPage(layout.start)).toBe(displayed);
    }
    next.importState({ ...start, shown: 16 });
    for (const room of lap) next.enterRoom(room);
    // New stable potion anchors append after the legacy practices and achievements.
    expect(next.shown).toBe(POTION_GUIDE_START);
    const saved = next.exportState();
    next.importState(saved);
    expect(next.shown).toBe(POTION_GUIDE_START);
  });
});

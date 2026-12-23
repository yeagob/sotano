import { describe, expect, it } from 'vitest';
import { potionPages } from '../src/content/book/potion-guide';
import { knownImageIds } from '../src/content/book/images';
import { MAT } from '../src/content/materials';
import { PARTS } from '../src/content/parts';
import { DRINK_IDS, POTIONS } from '../src/content/potions';
import { potionRecipePages } from '../src/content/recipe-ways';
import { brewOf, RECIPES, VEGAN_RECIPES } from '../src/content/recipes';
import { CHEST_FLASK_DRINKS } from '../src/content/tables/chests';
import { CRATE_FLASK_DRINKS } from '../src/content/tables/crates';
import { contentIds } from '../src/game/completion';
import { LOCALES } from '../src/i18n/locales';
import { withoutRetiredPotions } from '../src/save/retired-potions';
import { sampleSnapshot } from './helpers/run-snapshot';

const retired = 'stride-tonic';

describe('the retired potion', () => {
  it('is absent from active registries, both recipe books, the guide and all flask reward tables', () => {
    expect(DRINK_IDS).not.toContain(retired);
    expect(POTIONS).not.toHaveProperty(retired);
    expect(contentIds().recipes).not.toContain(retired);
    expect(knownImageIds()).not.toContain('icon/potion/' + retired);
    for (const table of [CHEST_FLASK_DRINKS, CRATE_FLASK_DRINKS]) {
      expect(table.kind).toBe('runtime');
      expect(table.entries.map(entry => entry.value)).not.toContain(retired);
      expect(table.entries.map(entry => entry.value)).toContain('folding-tincture');
    }
    for (const recipes of [RECIPES, VEGAN_RECIPES]) expect(recipes.map(r => r.potion)).not.toContain(retired);
    for (const scope of ['beings', 'plant-mineral'] as const) {
      const ids = potionRecipePages(scope).map(page => page.potion);
      expect(ids).not.toContain(retired);
      expect(ids).toContain('folding-tincture');
    }
    for (const code of ['es', 'en'] as const) expect(JSON.stringify(potionPages(code))).not.toContain(retired);
    for (const locale of LOCALES) {
      expect(Object.keys(locale.messages).some(key => key.includes(retired))).toBe(false);
    }
  });

  it('former ingredients follow ordinary deterministic fallbacks and do not change bough and dirt', () => {
    const mind = PARTS.find(part => part.source === 'craving' && part.kind === 'mind')!;
    for (const material of [[MAT.bough, MAT.sand], [MAT.sand, MAT.bough]]) expect(brewOf(material)).toBe('plain-tonic');
    expect(brewOf([mind])).toBe('nimble-tincture');
    expect(brewOf([MAT.bough, MAT.dirt])).toBe('folding-tincture');
  });

  it('remaps the active hand and saved pickup references without mutating the old snapshot', () => {
    const old = sampleSnapshot();
    const pickup = old.things.pickups[1];
    const flask = { potion: retired };
    old.player.hand = [MAT.brick, flask, MAT.stone];
    old.player.handCharges = [1, 0, 2];
    old.player.activeSlot = 1;
    old.things.pickups.splice(0, 0, { ...pickup, carried: flask, type: 'flask' });
    old.extra.serpent = 2;
    old.things.labs[0].bulb.push(flask);
    const copy = structuredClone(old);
    const next = withoutRetiredPotions(old);
    expect(old).toEqual(copy);
    expect(next.player.hand).toEqual([MAT.brick, MAT.stone]);
    expect(next.player.activeSlot).toBe(-1);
    expect(next.player.handCharges).toEqual([1, 2]);
    expect(next.extra.serpent).toBe(1);
    expect(next.things.pickups[1]).toBe(pickup);
    expect(next.things.labs[0].bulb).toEqual(copy.things.labs[0].bulb.slice(0, -1));
    expect(withoutRetiredPotions(next)).toBe(next);
  });
});

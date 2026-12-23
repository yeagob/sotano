// The Recipe Book and the Book of Secrets (docs/design/built/practices/RECIPE-BOOK.md): the book is read from the
// game's data, so it can never miss a recipe, a meal or a presence that takes something; the practice that opens it;
// and the controls that open it on every device.

import { afterEach, describe, expect, it } from 'vitest';
import { FAMILIES, FLESH_TONICS, RECIPES, VEGAN_RECIPES, ECHO, FALLBACK } from '../src/content/recipes';
import { POTION_IDS, POTIONS, type PotionId } from '../src/content/potions';
import { PART_KINDS, PARTS } from '../src/content/parts';
import { MATERIALS } from '../src/content/materials';
import { PRESENCE_TALK, PRESENCES, unlocksPresence, type PresenceId } from '../src/content/presences';
import { ITEM_BY_ID } from '../src/content/items';
import { mealOf } from '../src/game/kitchen';
import { guideAccepts, potionSearchKey, recipeSearchMatches, recipeBook, recipeBookHtml, recipesKeyOutcome, potionName, type Way } from '../src/game/recipe-book';
import { validateItem } from '../src/items/validate';
import { isHandedOut } from '../src/items/pool';
import { BASE_STATS, STAT_LIMITS, computeStats } from '../src/core/stats';
import { BINDING, CONTROL_ROWS, PAD, contextsFor } from '../src/input/bindings';
import { setLocale, t, type MessageKey } from '../src/i18n';
import type { Carried } from '../src/entities/player';
import { textOnlyIngredients } from './helpers/book-drawn';

const book = recipeBook();
const icons = {
  flask: (id: PotionId) => `flask:${id}`, material: (m: number) => `mat:${m}`, part: (kind: string, source: string) => `part:${source}.${kind}`,
  container: () => 'container:heart',
};
const page = (id: PotionId) => book.potions.find(p => p.potion === id);

afterEach(() => setLocale('en'));

describe('the Recipe Book covers what the data defines', () => {
  it('every potion of the game has a page: brewed ones in the alembic chapter, meals in the kitchen chapter', () => {
    const shown = [...book.potions.map(p => p.potion), ...book.meals.map(m => m.potion)];
    expect([...shown].sort()).toEqual([...POTION_IDS].sort());
    for (const p of book.potions) expect(p.ways.length, p.potion).toBeGreaterThan(0);
    for (const m of book.meals) expect(POTIONS[m.potion].meal, m.potion).toBe(true);
  });

  it('every named recipe is written on its potion\'s page with all of its slots', () => {
    for (const r of RECIPES) {
      const ways = page(r.potion)!.ways.filter((w): w is Extract<Way, { kind: 'recipe' }> => w.kind === 'recipe');
      const counted = ways.map(w => w.ingredients.reduce((n, g) => n + (g.kind === 'part' ? g.count : 1), 0));
      expect(counted, r.potion).toContain(r.slots.length);
      expect(ways.some(w => (w.patterns ?? null) === (r.patterns ?? null)), r.potion).toBe(true);
    }
  });

  it('every family potion is written with its path and its deepest part', () => {
    for (const [path, kinds] of Object.entries(FAMILIES)) for (const [deepest, id] of Object.entries(kinds)) {
      expect(page(id as PotionId)!.ways, `${path} ${deepest}`).toContainEqual({ kind: 'family', path, deepest });
    }
  });

  it('every flesh tonic is written, the echo and the plain tonic too', () => {
    FLESH_TONICS.forEach((id, i) => {
      const ways = page(id)!.ways;
      const flesh = ways.some(w => w.kind === 'flesh' && w.count === i + 1);
      const recipe = ways.some(w => w.kind === 'recipe' && w.ingredients.length === 1 && w.ingredients[0].kind === 'part'
        && w.ingredients[0].part === 'flesh' && w.ingredients[0].count === i + 1);
      expect(flesh || recipe, id).toBe(true);
    });
    expect(page(ECHO)!.ways).toContainEqual({ kind: 'echo' });
    expect(page(FALLBACK)!.ways).toContainEqual({ kind: 'fallback' });
  });

  it('every part kind cooks into a meal the book names', () => {
    for (const kind of PART_KINDS) {
      const meal = book.meals.find(m => m.potion === mealOf(kind));
      expect(meal?.parts, kind).toContain(kind);
    }
  });

  it('every presence that takes something from the hand has a page, and every page takes something', () => {
    const samples: Carried[] = [...PARTS, ...MATERIALS.map(m => m.id), { potion: 'plain-tonic' }];
    const takers = PRESENCES.map(p => p.id as PresenceId)
      .filter(id => samples.some(c => unlocksPresence(id, c)));
    // the Trickster takes no part from the hand: its page shows its price, one red heart container (TRICKSTER.md)
    expect(book.offerings.map(o => o.presence).sort()).toEqual([...takers, 'trickster'].sort());
    for (const o of book.offerings) expect(o.takes.length, o.presence).toBeGreaterThan(0);
    expect(takers.length).toBeGreaterThan(0);
  });

  it('the notes read the alembic and the kitchen from their own numbers', () => {
    expect(book.bulb).toBe(3);
    expect(book.brews).toBe(3);
    expect(book.cooks).toBe(3);
  });
});

describe('the Roots recipe book contains only ways that use beings', () => {
  it('keeps part routes but does not publish vegetable and mineral routes', () => {
    const clear = page('clear-infusion')!;
    expect(clear.ways.some(w => w.kind === 'recipe' && w.ingredients.some(g => g.kind === 'part'))).toBe(true);
    expect(VEGAN_RECIPES.some(r => r.potion === 'clear-infusion' && r.slots.every(s => 'materials' in s))).toBe(true);
    for (const p of book.potions) {
      expect(p.ways.length).toBeGreaterThan(0);
      for (const w of p.ways) if (w.kind === 'recipe') expect(w.ingredients.some(g => g.kind === 'part'), p.potion).toBe(true);
    }
    const plantBook = recipeBook('plant-mineral');
    const plantClear = plantBook.potions.find(p => p.potion === 'clear-infusion')!;
    expect(plantClear.ways.some(w => w.kind === 'recipe' && w.ingredients.every(g => g.kind === 'materials'))).toBe(true);
    expect(plantBook.potions.every(p => p.ways.every(w => w.kind === 'recipe' && w.ingredients.every(g => g.kind === 'materials')))).toBe(true);
    const vegan = VEGAN_RECIPES.find(r => r.potion === 'clear-infusion')!;
    expect(clear.ways.some(w => w.kind === 'recipe' && w.ingredients.length === vegan.slots.length && w.ingredients.every(g => g.kind === 'materials'))).toBe(false);
  });

  it('renders actual part icons and labels each numerical stat in both languages', () => {
    for (const lang of ['en', 'es']) {
      setLocale(lang);
      const html = recipeBookHtml(book, icons, 'keyboard');
      expect(html).toContain('part:doubt.mind');
      const clear = html.match(/<li class="page" data-potion="clear-infusion"[\s\S]*?<\/li>/)?.[0] ?? '';
      expect(clear).toContain(t('stat.range'));
      expect(clear).toContain(t('stat.shotSpeed'));
      expect(clear).toContain('data-stat="range"');
      expect(clear).toContain('data-stat="shotSpeed"');
      expect(clear).toContain('180');
      expect(clear).not.toContain('mat:');
    }
  });
});

describe('the Recipe Book on screen', () => {
  it('names every potion, meal and presence in English and in Spanish, with no raw message key', () => {
    for (const lang of ['en', 'es']) {
      setLocale(lang);
      const html = recipeBookHtml(book, icons, 'keyboard');
      for (const p of book.potions) expect(html, `${lang} ${p.potion}`).toContain(potionName(p.potion).replace(/'/g, '&#39;'));
      for (const m of book.meals) expect(html, `${lang} ${m.potion}`).toContain(t(POTIONS[m.potion].name));
      for (const o of book.offerings) expect(html, `${lang} ${o.presence}`).toContain(t(PRESENCE_TALK[o.presence].name).replace(/'/g, '&#39;'));
      expect(html).not.toMatch(/recipes\.[a-z]/);
      expect(html).not.toMatch(/codex\.[a-z]/);
      expect(html).not.toContain('{');
    }
  });

  it('draws every flask with its icon, and closes with the inventory action', () => {
    const html = recipeBookHtml(book, icons, 'gamepad');
    for (const p of book.potions) expect(html).toContain(`flask:${p.potion}`);
    expect(html).toContain('data-act="inventory"');
    expect(html).toContain(t('recipes.close.pad' as MessageKey));
  });

  it('the book key opens the book, and closes it when the book is what the screen shows', () => {
    expect(recipesKeyOutcome(false, 'menu')).toBe('open');
    expect(recipesKeyOutcome(true, 'items')).toBe('open');
    expect(recipesKeyOutcome(true, 'recipes')).toBe('close');
  });
});

describe('the Book of Secrets (the practice that opens the book)', () => {
  const def = ITEM_BY_ID.get('bookofsecrets')!;

  it('is a valid mind practice of one star, handed out only by the Roots', () => {
    expect(def).toBeDefined();
    expect(validateItem(def)).toEqual([]);
    expect(def.tags).toContain('mind');
    expect(def.quality).toBe(1);
    expect(def.pools).toEqual({ roots: 1 });
    expect(isHandedOut(def)).toBe(true);
  });

  it('opens the book through the recipes stat: a 0/1 switch, off by default, on while held', () => {
    expect(BASE_STATS.recipes).toBe(0);
    expect(STAT_LIMITS.recipes).toEqual([0, 1]);
    expect(def.stats).toEqual([{ stat: 'recipes', layer: 'add', value: 1 }]);
    const held = computeStats((def.stats ?? []).map(m => ({ ...m, source: def.id })));
    expect(held.recipes).toBe(1);
    // two copies never push the switch past 1
    const twice = computeStats([...(def.stats ?? []), ...(def.stats ?? [])].map(m => ({ ...m, source: def.id })));
    expect(twice.recipes).toBe(1);
  });
});

describe('every ingredient in the book is drawn with its icon, not only written (issue #358)', () => {
  it('no ingredient of a recipe, a family, the flesh tonics, the echo, the Plain Tonic, a meal or an offering is text only', () => {
    for (const lang of ['en', 'es']) {
      setLocale(lang);
      expect(textOnlyIngredients(recipeBookHtml(book, icons, 'keyboard')), lang).toEqual([]);
    }
  });

  it('draws the echo and the Plain Tonic with the part icons they stand for, not a rule alone', () => {
    const html = recipeBookHtml(book, icons, 'keyboard');
    const echo = html.match(/<li class="page" data-potion="echo-draught"[\s\S]*?<\/li>/)?.[0] ?? '';
    for (const p of ['body', 'mind', 'emotion', 'will']) expect(echo, p).toContain(`data-path="${p}"`);
    // four path icons in the way (the page's own flask is the fifth image)
    expect(echo.slice(echo.indexOf('class="ways"')).match(/<img/g)?.length, 'echo icons').toBe(4);
    const plain = html.match(/<li class="page" data-potion="plain-tonic"[\s\S]*?<\/li>/)?.[0] ?? '';
    for (const kind of ['flesh', 'heart', 'mind', 'essence']) expect(plain, kind).toContain(`part:doubt.${kind}`);
  });

  it('draws the meals with their part icons and the Trickster\'s price with the red heart', () => {
    const html = recipeBookHtml(book, icons, 'keyboard');
    const small = html.match(/<li class="page" data-potion="meal-small"[\s\S]*?<\/li>/)?.[0] ?? '';
    expect(small).toContain('part:doubt.flesh');
    const hearty = html.match(/<li class="page" data-potion="meal-hearty"[\s\S]*?<\/li>/)?.[0] ?? '';
    expect(hearty).toContain('part:doubt.heart');
    const trickster = html.match(/<li class="page offering" data-presence="trickster"[\s\S]*?<\/li>/)?.[0] ?? '';
    expect(trickster).toContain('container:heart');
  });

  it('a family draws every kind of its path up to the deepest, and the mender\'s "any" draws each kind', () => {
    const html = recipeBookHtml(book, icons, 'keyboard');
    const lucidCordial = html.match(/<li class="page" data-potion="lucid-cordial"[\s\S]*?<\/li>/)?.[0] ?? '';
    // the mind path's family up to a heart: its flesh, mind and heart parts, drawn from the path's example projection
    for (const kind of ['flesh', 'mind', 'heart']) expect(lucidCordial, kind).toContain(`part:doubt.${kind}`);
    expect(lucidCordial).not.toContain('part:doubt.essence');
    const mender = html.match(/<li class="page offering" data-presence="mender"[\s\S]*?<\/li>/)?.[0] ?? '';
    for (const kind of ['flesh', 'heart', 'mind', 'essence']) expect(mender, kind).toContain(`part:doubt.${kind}`);
  });

  it('the check catches a chip with no icon (the book would fail without a part icon)', () => {
    const bare = recipeBookHtml(book, { flask: id => `flask:${id}`, material: m => `mat:${m}` }, 'keyboard');
    expect(textOnlyIngredients(bare).length).toBeGreaterThan(0);
  });
});

describe('the Recipe Book\'s controls (sotano-controls)', () => {
  const b = BINDING.recipes;

  it('J on the keyboard in play, on the pause card and on the screen', () => {
    expect(b.keyboard.keys).toEqual(['KeyJ']);
    for (const c of ['play', 'paused', 'inventory'] as const) expect(contextsFor(b, 'keyboard')).toContain(c);
  });

  it('D-pad Down on a pad, in play only (in the menus the d-pad navigates)', () => {
    expect(b.gamepad.buttons).toEqual([PAD.DOWN]);
    expect(contextsFor(b, 'gamepad')).toEqual(['play']);
    expect(contextsFor(BINDING.navigate, 'gamepad')).not.toContain('play');
  });

  it('its own tab of the menu on touch, on the pause card and the screen', () => {
    expect(b.touch.control).toBe('menuButton');
    expect(contextsFor(b, 'touch')).toEqual(['paused', 'inventory']);
  });

  it('is listed on the pause card\'s controls', () => {
    expect(CONTROL_ROWS).toContain('recipes');
  });
});

describe('ingredient field guide (#1001)', () => {
  const sources = (id: PotionId) => {
    const page = book.potions.find(p => p.potion === id)!;
    return PARTS.filter(part => page.ways.some(w => guideAccepts(w, part))).map(p => p.id);
  };

  it('uses the ingredient path, including traces from outside and gifts, and only the requested part', () => {
    const hearts = sources('ember-tonic');
    expect(hearts).toEqual(expect.arrayContaining(['panic.heart', 'ice-giant.heart', 'ferryback.heart']));
    expect(hearts.every(id => id.endsWith('.heart'))).toBe(true);
    expect(hearts).not.toContain('doubt.heart');
    expect(sources('rebirth-draught')).toEqual(expect.arrayContaining(['panic.heart', 'doubt.mind', 'perfectionism.flesh']));
  });

  it('distinguishes a line from a pattern and handles unrestricted and alternative slots', () => {
    expect(sources('questioning-tincture').sort()).toEqual(['doubt.mind', 'paralysis.mind', 'second-guessing.mind']);
    expect(sources('reconsidering-tincture')).toEqual(['rumination.mind']);
    expect(sources('elixir-of-choice')).toHaveLength(12);
    expect(sources('restoring-draught')).toEqual(PARTS.filter(p => p.kind === 'flesh').map(p => p.id));
    expect(guideAccepts({ kind: 'recipe', ingredients: [{ kind: 'materials', materials: [1] }] }, PARTS[0])).toBe(false);
  });

  it('only illustrates discovered sources and folds tiers and allies together without inventing drops', () => {
    setLocale('es');
    const options = { discoveries: ['panic:black', 'panic:red:ally', 'ice-giant:guard:1', 'unknown'] };
    const html = recipeBookHtml(book, icons, 'keyboard', options);
    expect(html).toContain('1 corazón de un ser de la familia Ímpetu');
    const guide = html.split('data-chapter="guide"')[1].split('</section>')[0];
    expect(guide.match(/data-source=/g)).toHaveLength(2);
    expect(guide).toContain('Las proyecciones suelen dejar partes al liberarlas.');
    expect(guide).toContain('part:ice-giant.heart');
    expect(guide).not.toContain('part:ice-giant.essence');
    expect(guide).not.toContain('doubt');
    expect(recipeBookHtml(recipeBook('plant-mineral'), icons, 'touch', options)).not.toContain('data-chapter="guide"');
  });

  it('labels ingredient families separately from potion affinity in both languages', () => {
    for (const [lang, will, mind, body, emotion] of [
      ['es', 'Ímpetu', 'Ideas', 'Materia', 'Sentir'],
      ['en', 'Drive', 'Ideas', 'Matter', 'Feeling'],
    ] as const) {
      setLocale(lang);
      const html = recipeBookHtml(book, icons, 'keyboard', { discoveries: ['panic', 'doubt', 'perfectionism', 'comparison'] });
      const rebirth = html.match(/<li class="page" data-potion="rebirth-draught"[\s\S]*?<\/li>/)?.[0] ?? '';
      for (const family of [will, mind, body]) expect(rebirth).toContain(family);
      const guide = html.split('data-chapter="guide"')[1].split('</section>')[0];
      for (const family of [will, mind, body, emotion]) expect(guide).toContain(family);
      expect(html).not.toContain('recipes.familyName.');
      // Finished-potion path chips deliberately retain the established path vocabulary.
      expect(rebirth).toContain(lang === 'es' ? 'mente</em>' : 'mind</em>');
    }
  });

  it('uses family names in family and echo routes while retaining path IDs', () => {
    for (const [lang, mind, will] of [['es', 'Ideas', 'Ímpetu'], ['en', 'Ideas', 'Drive']] as const) {
      setLocale(lang);
      const html = recipeBookHtml(book, icons, 'keyboard');
      const lucid = html.match(/<li class="page" data-potion="lucid-cordial"[\s\S]*?<\/li>/)?.[0] ?? '';
      expect(lucid).toContain(mind);
      expect(lucid).toContain(lang === 'es' ? 'familia Ideas' : 'Ideas family');
      const echo = html.match(/<li class="page" data-potion="echo-draught"[\s\S]*?<\/li>/)?.[0] ?? '';
      expect(echo).toContain(will);
      expect(echo).toContain('data-path="will"');
      expect(echo).toContain(lang === 'es' ? 'dos o más familias' : 'two or more families');
    }
  });

  it('has a localized name and an affinity for every source', () => {
    for (const lang of ['en', 'es'] as const) {
      setLocale(lang);
      const discoveries = [...new Set(PARTS.map(p => p.source))];
      const html = recipeBookHtml(book, icons, 'keyboard', { discoveries });
      expect(html).not.toContain('recipes.source.');
      expect(html.match(/data-source=/g)).toHaveLength(discoveries.length);
    }
  });
});

describe('potion recipe search (#965)', () => {
  it('ignores case, accent marks and surrounding whitespace', () => {
    expect(potionSearchKey('  POCIÓN ÁZUL  ')).toBe('pocion azul');
    expect(potionSearchKey('Pocio\u0301n')).toBe('pocion');
  });

  it('renders whole effects for indexing and expanded details in both books and languages', () => {
    for (const lang of ['es', 'en'] as const) for (const scope of ['beings', 'plant-mineral'] as const) {
      setLocale(lang);
      const html = recipeBookHtml(recipeBook(scope), icons, 'keyboard');
      const card = (id: string) => html.match(new RegExp(`<li class="page" data-potion="${id}"[^]*?<\/li>`))?.[0] ?? '';
      const tincture = card('questioning-tincture');
      expect(recipeSearchMatches(potionSearchKey(tincture), [lang === 'es' ? 'llave menos' : 'key less'])).toBe(true);
      const folding = card('folding-tincture');
      const detailOnly = lang === 'es' ? 'bloque mas bajo' : 'block shorter';
      expect(recipeSearchMatches(potionSearchKey(folding.split('recipe-full-effect')[0]), [detailOnly])).toBe(false);
      expect(recipeSearchMatches(potionSearchKey(folding), [detailOnly])).toBe(true);
      expect(folding).toContain('data-recipe-ingredient');
      expect(html).toContain('<dialog class="recipe-detail"');
    }
  });

  it('renders exactly one search field in the potion chapter of each catalogue', () => {
    for (const scope of ['beings', 'plant-mineral'] as const) {
      const html = recipeBookHtml(recipeBook(scope), icons, 'keyboard');
      expect(html.match(/type="search"/g)).toHaveLength(1);
      expect(html).toMatch(/data-chapter="potions"[^]*type="search"[^]*id="potion-recipe-pages"/);
      expect(html).toContain('role="status"');
    }
  });
});

describe('brewing polarity instructions', () => {
  it('renders the correct player-facing guidance in both books and languages', () => {
    for (const lang of ['es', 'en'] as const) {
      setLocale(lang);
      const beings = recipeBookHtml(recipeBook('beings'), icons, 'keyboard');
      const plant = recipeBookHtml(recipeBook('plant-mineral'), icons, 'keyboard');
      expect(beings).toContain(lang === 'es' ? 'Si hay partes de seres, usa una intención negativa' : 'If any are parts of beings, use a negative intention');
      expect(beings).toContain(lang === 'es' ? 'si solo hay vegetales y minerales, usa una positiva' : 'for plants and minerals only, use a positive one');
      expect(plant).toContain(lang === 'es' ? 'Para estas recetas vegetales y minerales, usa una intención positiva' : 'For these plant and mineral recipes, use a positive intention');
    }
  });
});

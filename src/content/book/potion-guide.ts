// One generated wall panel per drink, sourced from the same routes as the recipe menu.
import { DRINK_IDS, POTIONS, flaskSips, sipSeconds, type PotionId } from '../potions';
import { potionRecipePages, type Ingredient, type Way } from '../recipe-ways';
import { fits } from '../recipes';
import type { PartFamily } from '../patterns';
import { PARTS, familyPart, type PartDef, type PartKind } from '../parts';
import { ENEMY_BY_ID } from '../enemies';
import { CREATURE_BY_ID } from '../creatures';
import { mat } from '../materials';
import { EN } from '../../i18n/locales/en';
import { ES } from '../../i18n/locales/es';
import type { MessageKey } from '../../i18n';
import { GUIDE_ROOMS, GUIDE_SLOTS } from './achievement-guide';
import type { BookPage, Lang, PlatePanel, RoomKey, Slot } from './index';

export const POTION_GUIDE_PAGES = Math.ceil(DRINK_IDS.length / GUIDE_SLOTS);
export const POTION_GUIDE_PREFIX = 'potion-guide-';
const BEING_RECIPES = new Map(potionRecipePages('beings').map(p => [p.potion, p.ways]));
const VEGAN_RECIPES = new Map(potionRecipePages('plant-mineral').map(p => [p.potion, p.ways]));
const catalogs = { en: EN, es: ES } as const;

export interface PotionIngredientIcon {
  readonly material?: number;
  readonly part?: PartDef;
  readonly family?: PartFamily;
  readonly kind?: PartKind;
}

export interface PanelRecipe {
  readonly label: string;
  readonly text: string;
  readonly icons: readonly PotionIngredientIcon[];
}

function msg(lang: Lang, key: MessageKey, params: Record<string, string | number> = {}): string {
  const value = catalogs[lang].messages[key];
  const text = typeof value === 'string' ? value : (params.n === 1 ? value.one ?? value.other : value.other);
  return text.replace(/\{(\w+)\}/g, (all, key: string) => String(params[key] ?? all));
}

function sourceName(lang: Lang, id: string): string {
  const source = ENEMY_BY_ID.get(id) ?? CREATURE_BY_ID.get(id);
  return source ? catalogs[lang].content.enemies[id]?.name ?? source.name : msg(lang, `recipes.source.${id}` as MessageKey);
}

const familyName = (lang: Lang, family: PartFamily) => msg(lang, `recipes.familyName.${family}`);
const partCount = (lang: Lang, kind: PartKind, n: number) => msg(lang, `recipes.part.${kind}`, { n });
const list = (lang: Lang, names: readonly string[]) => new Intl.ListFormat(lang, { type: 'disjunction' }).format(names);

function ingredientText(lang: Lang, g: Ingredient): string {
  if (g.kind === 'materials') return list(lang, g.materials.map(m => {
    const d = mat(m);
    return catalogs[lang].content.materials[d.key] ?? d.name;
  }));
  const count = partCount(lang, g.part, g.count);
  if (g.pattern) return `${count} ${msg(lang, 'recipes.pattern', { name: sourceName(lang, g.pattern) })}`;
  if (g.lineage) return `${count} ${msg(lang, 'recipes.lineage', { name: sourceName(lang, g.lineage) })}`;
  if (g.path && g.path !== 'milagros') return `${count} ${msg(lang, 'recipes.fromFamily', { family: familyName(lang, g.path), n: g.count })}`;
  return count;
}

/** Select one legal combination of representative icons, honoring source restrictions. */
function recipeIcons(w: Extract<Way, { kind: 'recipe' }>): readonly PotionIngredientIcon[] {
  const choices = w.ingredients.flatMap<PotionIngredientIcon[]>(g => g.kind === 'materials'
    ? [[{ material: g.materials[0] }]]
    : Array.from({ length: g.count }, () => PARTS.filter(p => fits(g, p)).sort((a, b) => Number(ENEMY_BY_ID.has(b.source)) - Number(ENEMY_BY_ID.has(a.source))).map(part => ({ part }))));
  function select(index: number, picked: PotionIngredientIcon[]): PotionIngredientIcon[] | undefined {
    if (index === choices.length) return picked;
    for (const candidate of choices[index] as PotionIngredientIcon[]) {
      const sources = picked.flatMap(c => c.part ? [c.part.source] : []);
      if (candidate.part && w.patterns === 'same' && sources.some(s => s !== candidate.part!.source)) continue;
      if (candidate.part && w.patterns === 'distinct' && sources.includes(candidate.part.source)) continue;
      const result = select(index + 1, [...picked, candidate]);
      if (result) return result;
    }
  }
  return select(0, []) ?? [];
}

function describeWay(lang: Lang, w: Way): Omit<PanelRecipe, 'label'> {
  switch (w.kind) {
    case 'recipe': {
      const text = w.ingredients.map(i => ingredientText(lang, i)).join(' + ');
      const rule = w.patterns ? `. ${msg(lang, `book.potions.patterns.${w.patterns}`)}` : '';
      return { text: text[0].toLocaleUpperCase(lang) + text.slice(1) + rule, icons: recipeIcons(w) };
    }
    case 'family': {
      const family = familyName(lang, w.path);
      return {
        text: msg(lang, 'book.potions.family', { part: partCount(lang, w.deepest, 1), family }) + ' ' + msg(lang, `recipes.family.${w.deepest}`),
        icons: [{ family: w.path, kind: w.deepest }],
      };
    }
    case 'flesh':
      return {
        text: msg(lang, 'book.potions.flesh', { parts: partCount(lang, 'flesh', w.count) }),
        icons: Array.from({ length: w.count }, () => ({ family: 'body', kind: 'flesh' })),
      };
    case 'echo': return { text: msg(lang, 'recipes.way.echo'), icons: [{ family: 'body', kind: 'flesh' }, { family: 'mind', kind: 'mind' }] };
    case 'fallback': return { text: msg(lang, 'recipes.way.beingFallback'), icons: [] };
  }
}

const recipeCache = new Map<string, readonly PanelRecipe[]>();
export function potionGuideRecipes(lang: Lang, id: PotionId): readonly PanelRecipe[] {
  const key = lang + ':' + id;
  const cached = recipeCache.get(key);
  if (cached) return cached;
  const rows = ([[VEGAN_RECIPES, 'book.potions.vegan'], [BEING_RECIPES, 'book.potions.beings']] as const).map(([book, header]) => {
    const ways = book.get(id) ?? [];
    const way = ways[0];
    const label = msg(lang, header);
    if (!way) return { label, text: msg(lang, 'book.potions.noRecipe'), icons: [] };
    const display = describeWay(lang, way);
    // Elixir of Choice uses the same three kinds and three source groups in twelve permutations.
    if (id === 'elixir-of-choice' && header === 'book.potions.beings' && ways.length > 1) {
      return { label, text: msg(lang, 'book.potions.choice'), icons: display.icons };
    }
    return { label, text: display.text, icons: display.icons };
  });
  recipeCache.set(key, rows);
  return rows;
}

export function potionGuideIcon(icon: PotionIngredientIcon) {
  return icon.part?.familyItem ?? icon.part ?? (icon.family && icon.kind ? familyPart(icon.family, icon.kind) : undefined);
}

export const potionGuidePhrase = (lang: Lang, id: PotionId) => msg(lang, POTIONS[id].phrase);

function potionPanel(lang: Lang, id: PotionId): PlatePanel {
  const def = POTIONS[id];
  const seconds = sipSeconds({ potion: id }), total = flaskSips(id);
  const title = msg(lang, def.name, { item: msg(lang, 'recipes.echo.item') });
  const text = def.echo ? msg(lang, 'recipes.echo.effect', { rooms: seconds }) :
    msg(lang, def.effect, { rooms: seconds }).replace(new RegExp(` (?:for|durante) ${seconds} (?:seconds|segundos)\\.$`), '.');
  return {
    id: POTION_GUIDE_PREFIX + id, layout: 'plate', potion: id,
    title, text, subtitle: total > 1
      ? msg(lang, seconds ? 'potion.duration.sips' : 'potion.instant.sips', { total, seconds })
      : msg(lang, seconds ? 'book.potions.duration' : 'book.potions.onDrink', { seconds }),
    image: 'icon/potion/' + id,
  };
}

const byLanguage = new Map<Lang, readonly BookPage[]>();
export function potionPages(lang: Lang): readonly BookPage[] {
  const cached = byLanguage.get(lang);
  if (cached) return cached;
  const pages = Array.from({ length: POTION_GUIDE_PAGES }, (_, page): BookPage => {
    const panels: Partial<Record<RoomKey, Slot>> = {};
    for (const [i, room] of GUIDE_ROOMS.entries()) {
      const [north, south] = DRINK_IDS.slice(page * GUIDE_SLOTS + i * 2, page * GUIDE_SLOTS + i * 2 + 2).map(id => potionPanel(lang, id));
      if (north) panels[room] = { north, ...(south ? { south } : {}) };
    }
    return { id: `potions-${page + 1}`, kind: 'book', blank: true, panels };
  });
  byLanguage.set(lang, pages);
  return pages;
}

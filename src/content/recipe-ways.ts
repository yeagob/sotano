// Canonical alchemy routes for the recipe menu and the Roots' potion wall panels.
import type { PartKind } from './parts';
import type { PathName } from './palette';
import { ECHO, FALLBACK, FAMILIES, FLESH_TONICS, RECIPES, VEGAN_RECIPES, type DeepKind, type FamilyPath, type Slot } from './recipes';
import { DRINK_IDS, type PotionId } from './potions';

/** One thing a recipe asks for: `count` parts of a kind (narrowed by path, line or projection), or one block of a list. */
export type Ingredient =
  | { kind: 'part'; part: PartKind; count: number; path?: PathName; lineage?: string; pattern?: string }
  | { kind: 'materials'; materials: readonly number[] };

/** One way the alembic makes a potion. */
export type Way =
  | { kind: 'recipe'; ingredients: Ingredient[]; patterns?: 'same' | 'distinct' }
  | { kind: 'family'; path: FamilyPath; deepest: DeepKind }
  | { kind: 'flesh'; count: number }
  | { kind: 'echo' }
  | { kind: 'fallback' };

export interface PotionPage { potion: PotionId; ways: Way[] }
/** A recipe's slots as ingredients: identical slots are one ingredient with a count. */
function ingredients(slots: readonly Slot[]): Ingredient[] {
  const out: Ingredient[] = [];
  const keys: string[] = [];
  for (const s of slots) {
    const key = JSON.stringify(s);
    const at = keys.indexOf(key);
    if ('materials' in s) { out.push({ kind: 'materials', materials: s.materials }); keys.push(key); continue; }
    if (at >= 0) { const prev = out[at]; if (prev.kind === 'part') prev.count++; continue; }
    out.push({ kind: 'part', part: s.part, count: 1, ...(s.path ? { path: s.path } : {}), ...(s.lineage ? { lineage: s.lineage } : {}), ...(s.pattern ? { pattern: s.pattern } : {}) });
    keys.push(key);
  }
  return out;
}

/** A recipe that asks for exactly `n` flesh parts of any kind says what the flesh tonic of `n` says: the tonic is not repeated. */
const sameAsFlesh = (w: Way, n: number) =>
  w.kind === 'recipe' && w.ingredients.length === 1 && w.ingredients[0].kind === 'part' && w.ingredients[0].part === 'flesh'
  && w.ingredients[0].count === n && !w.ingredients[0].path && !w.ingredients[0].lineage && !w.ingredients[0].pattern && !w.patterns;

/** The book, from the game's data. */
export type RecipeBookScope = 'beings' | 'plant-mineral';

export function potionRecipePages(scope: RecipeBookScope): PotionPage[] {
  return DRINK_IDS.map(potion => {
    const selected = scope === 'beings' ? RECIPES : VEGAN_RECIPES;
    const ways: Way[] = selected.filter(r => r.potion === potion && (scope === 'beings' ? r.slots.some(s => 'part' in s) : r.slots.every(s => 'materials' in s)))
      .map(r => ({ kind: 'recipe' as const, ingredients: ingredients(r.slots), ...(r.patterns ? { patterns: r.patterns } : {}) }));
    if (scope === 'beings') {
    for (const [path, kinds] of Object.entries(FAMILIES) as [FamilyPath, Record<DeepKind, PotionId>][]) {
      for (const [deepest, id] of Object.entries(kinds) as [DeepKind, PotionId][]) if (id === potion) ways.push({ kind: 'family', path, deepest });
    }
    FLESH_TONICS.forEach((id, i) => { if (id === potion && !ways.some(w => sameAsFlesh(w, i + 1))) ways.push({ kind: 'flesh', count: i + 1 }); });
    if (potion === ECHO) ways.push({ kind: 'echo' });
    if (potion === FALLBACK) ways.push({ kind: 'fallback' });
    }
    return { potion, ways };
  }).filter(page => page.ways.length > 0);
}

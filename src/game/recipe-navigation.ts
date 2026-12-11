/** Both recipe books share J/D-pad Down; arrows switch between independently available books. */
export type RecipeTab = 'recipes' | 'nourishment';
export type RecipeAccess = Readonly<Record<RecipeTab, boolean>>;

export const isRecipeTab = (tab: string): tab is RecipeTab => tab === 'recipes' || tab === 'nourishment';

export function recipeKeyTarget(access: RecipeAccess, screenOpen: boolean, tab: string): RecipeTab | 'close' | null {
  if (screenOpen && isRecipeTab(tab) && access[tab]) return 'close';
  return access.recipes ? 'recipes' : access.nourishment ? 'nourishment' : null;
}

export function neighboringRecipeTab(access: RecipeAccess, tab: string, direction: number): RecipeTab | null {
  if (!access.recipes || !access.nourishment) return null;
  if (tab === 'recipes' && direction > 0) return 'nourishment';
  if (tab === 'nourishment' && direction < 0) return 'recipes';
  return null;
}

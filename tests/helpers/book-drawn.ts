// The Recipe Book's rule (issue #358): every ingredient the book names is drawn with an icon, not only written.
// Reads the book's HTML (recipeBookHtml) and lists every chip and every way that has no image in it. A chip is one
// ingredient (a part, a material, a red heart container, a path with its parts); a way is one line of a potion's
// recipe, a meal or an offering. Used by tests/recipe-book.test.ts and tests/nourishment-book.test.ts.

/** The page each chip or way belongs to, and what in it is text only. Empty when every ingredient is drawn. */
export function textOnlyIngredients(html: string): string[] {
  const out: string[] = [];
  for (const page of html.match(/<li class="page[\s\S]*?<\/li>/g) ?? []) {
    const id = /data-(?:potion|presence)="([^"]+)"/.exec(page)?.[1] ?? '?';
    for (const chip of page.match(/<span class="chip[^"]*"[\s\S]*?<\/span>/g) ?? []) {
      if (!chip.includes('<img')) out.push(`${id}: ${chip}`);
    }
    for (const way of page.match(/<div class="way">[\s\S]*?<\/div>/g) ?? []) {
      if (!way.includes('<img')) out.push(`${id}: ${way}`);
    }
  }
  return out;
}

/** How many ingredient chips the book draws, so a test can show that the check looked at something. */
export function drawnChips(html: string): number {
  return (html.match(/<span class="chip[^"]*"[\s\S]*?<\/span>/g) ?? []).filter(chip => chip.includes('<img')).length;
}

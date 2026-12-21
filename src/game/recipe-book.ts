import { potionStatReadout } from './potion-stat-readout';
// The Recipe Book (the Book of Secrets, docs/design/built/practices/RECIPE-BOOK.md): a tab of the menu screen that
// explains every brew of the alembic, every meal of the kitchen and what each presence takes. Everything in it is read
// from the game's own data (RECIPES, FAMILIES, FLESH_TONICS, POTIONS, mealOf, PRESENCE_KEY, PRESENCE_PARTS,
// GARDEN_MATERIALS), so a new recipe or presence shows up here without a word copied by hand
// (tests/recipe-book.test.ts fails when one is missing). Pure: a model, then HTML from it; the HUD passes the icons.
// Every word goes through i18n; every colour is a palette token.

import { fits, potionPath, ECHO, FALLBACK, FAMILIES, FLESH_TONICS, ICE, KIND_DEPTH, RECIPES, VEGAN_RECIPES, type DeepKind, type FamilyPath, type Slot } from '../content/recipes';
import { flaskSeconds, POTION_IDS, POTIONS, type PotionId } from '../content/potions';
import { CREATURE_BY_ID } from '../content/creatures';
import { IMAGINATION_NAMES, PARTS, type PartDef, PART_KINDS, type PartKind } from '../content/parts';
import { GARDEN_MATERIALS } from '../content/materials';
import { ENEMY_BY_ID } from '../content/enemies';
import {
  PRESENCE_KEY, PRESENCE_PARTS, PRESENCE_TALK, PRESENCES, type PresenceId,
} from '../content/presences';
import { palCss, PATH_GLYPH, type PalToken, type PathName } from '../content/palette';
import { locale, t, type MessageKey } from '../i18n';
import { partText, enemyText, materialName, pathName } from '../i18n/content';
import { forDevice } from '../input/labels';
import type { Device } from '../input/bindings';
import { BULB, BREWS } from './alembic';
import { COOKS, mealOf } from './kitchen';

// ───────────────────────── the model ─────────────────────────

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
export interface MealPage { potion: PotionId; parts: PartKind[] }

/** What a presence takes from the hand. */
export type Takes =
  | { kind: 'part'; part: PartKind | 'any'; count: number }
  | { kind: 'materials'; materials: readonly number[] }
  | { kind: 'container' };

export interface OfferingPage { presence: PresenceId; takes: Takes[] }

export interface RecipeBook {
  scope: RecipeBookScope;
  potions: PotionPage[];
  meals: MealPage[];
  offerings: OfferingPage[];
  /** Things the alembic's bulb holds, brews per alembic, cooks per kitchen. */
  bulb: number; brews: number; cooks: number;
}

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

/** Scope only filters presentation, never the alembic matcher. */
export function recipeBook(scope: RecipeBookScope = 'beings'): RecipeBook {
  const potions: PotionPage[] = POTION_IDS.filter(id => !POTIONS[id].meal).map(potion => {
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
  if (scope === 'plant-mineral') return { scope, potions, meals: [], offerings: [], bulb: BULB, brews: BREWS, cooks: COOKS };
  const meals: MealPage[] = POTION_IDS.filter(id => POTIONS[id].meal)
    .map(potion => ({ potion, parts: PART_KINDS.filter(k => mealOf(k) === potion) }));
  const offerings: OfferingPage[] = PRESENCES.map(p => p.id as PresenceId).map(presence => {
    const takes: Takes[] = [];
    const key = PRESENCE_KEY[presence];
    if (key === 'garden') takes.push({ kind: 'materials', materials: GARDEN_MATERIALS });
    else if (key !== 'none') takes.push({ kind: 'part', part: key, count: PRESENCE_PARTS[presence] ?? 1 });
    // the Trickster asks for no part: its price is one red heart container (TRICKSTER.md)
    if (presence === 'trickster') takes.push({ kind: 'container' });
    return { presence, takes };
  }).filter(o => o.takes.length);
  return { scope, potions, meals, offerings, bulb: BULB, brews: BREWS, cooks: COOKS };
}

// ───────────────────────── words ─────────────────────────

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const th = (k: MessageKey, p?: Record<string, string | number>) => esc(t(k, p));

/** "A or B or C" in the language on screen (Intl's own list, so no word order is assumed). */
function orList(words: readonly string[]): string {
  try { return new Intl.ListFormat(locale(), { type: 'disjunction' }).format(words); } catch { return words.join(' / '); }
}

/** A potion's name in the book: the echo names "a practice" in place of the one it will carry. */
export function potionName(id: PotionId): string {
  return POTIONS[id].echo ? t(POTIONS[id].name, { item: t('recipes.echo.item') }) : t(POTIONS[id].name);
}

/** A potion's effect in the book: its own effect line, with the rooms it lasts. */
export function potionEffect(id: PotionId): string {
  return POTIONS[id].echo ? t('recipes.echo.effect', { rooms: flaskSeconds({ potion: id }) }) : t(POTIONS[id].effect, { rooms: flaskSeconds({ potion: id }) });
}

function lineName(source: string): string {
  const e = ENEMY_BY_ID.get(source) ?? CREATURE_BY_ID.get(source);
  if (e) return enemyText(e).name;
  return t(`recipes.source.${source}` as MessageKey);
}

// Labels are presentation-only: the underlying potion and ingredient paths remain stable.
const familyName = (p: FamilyPath) => t(`recipes.familyName.${p}` as MessageKey);
const isFamilyPath = (p: PathName): p is FamilyPath => p !== 'milagros';

// ───────────────────────── HTML ─────────────────────────

/** The icons the HUD draws (canvas data URLs), so this stays pure. `container` is the red heart the Trickster trades for. */
export interface BookIcons { portrait?(source: string): string | undefined; flask(id: PotionId): string; material(id: number): string; part?(kind: PartKind, source: string): string; familyPart?(kind: PartKind, family: FamilyPath): string; container?(): string }

// A real in-game part represents the kind and path; text and rules remain authoritative.
const PATH_EXAMPLE: Record<FamilyPath, string> = { body: 'craving', mind: 'doubt', emotion: 'comparison', will: 'autopilot' };

const labelledPathChip = (p: PathName, label: string) =>
  `<em class="path" style="--p:${palCss(`path.${p}.base` as PalToken)}">${PATH_GLYPH[p]} ${esc(label)}</em>`;

const pathChip = (p: PathName) => labelledPathChip(p, pathName(p));

const familyChip = (p: FamilyPath) => labelledPathChip(p, familyName(p));

/** A part's icon: its kind drawn from `source` (the projection or path it stands for). Empty without icons. */
function partImg(kind: PartKind, icons: BookIcons | null, source: string, family?: FamilyPath): string {
  if (!icons) return '';
  const src = (family && icons.familyPart?.(kind, family)) || icons.part?.(kind, source);
  const label = family ? t(`parts.name.${kind}`, { family: familyName(family) }) : t(`recipes.guide.${kind}` as MessageKey);
  return src ? `<img src="${src}" alt="" data-piece="${esc(label)}">` : '';
}

const inspectIngredient = (html: string) => `<button type="button" class="recipe-inspect" data-recipe-ingredient>${html}</button>`;

/** A category of parts ("any") is drawn with the representative icon of each kind, in kind order. */
function partImages(part: PartKind | 'any', icons: BookIcons | null, source: string, family?: FamilyPath): string {
  const kinds: readonly PartKind[] = part === 'any' ? PART_KINDS : [part];
  return kinds.map(k => partImg(k, icons, source, family)).join('');
}

function partChip(part: PartKind | 'any', count: number, icons: BookIcons | null, extra = '', source = 'doubt', family?: FamilyPath): string {
  return `<span class="chip part" data-part="${part}">${partImages(part, icons, source, family)}${th(`recipes.part.${part}` as MessageKey, { n: count })}${extra}</span>`;
}

function materialsChip(materials: readonly number[], icons: BookIcons): string {
  const imgs = materials.map(m => `<img src="${icons.material(m)}" alt="" data-piece="${esc(materialName(m))}">`).join('');
  return `<span class="chip block">${imgs}${esc(orList(materials.map(materialName)))}</span>`;
}

function ingredientHtml(g: Ingredient, icons: BookIcons): string {
  if (g.kind === 'materials') return materialsChip(g.materials, icons);
  const extra = g.path ? ' ' + (isFamilyPath(g.path) ? th('recipes.fromFamily', { family: familyName(g.path), n: g.count }) : th('recipes.fromPath', { path: pathName(g.path) })) : g.lineage || g.pattern ? ''
    : ' ' + th('recipes.fromAny');
  const label = g.lineage ? ' ' + th('recipes.lineage', { name: lineName(g.lineage) }) :
    g.pattern ? ' ' + th('recipes.pattern', { name: lineName(g.pattern) }) : extra;
  const family = !g.pattern && !g.lineage && g.path && isFamilyPath(g.path) ? g.path : undefined;
  return partChip(g.part, g.count, icons, label, g.pattern ?? g.lineage ?? (family && PATH_EXAMPLE[family]) ?? 'doubt', family);
}

/** The kinds a family may hold: its deepest kind and every shallower one (a family is parts of one path, up to the deepest). */
const familyKinds = (deepest: DeepKind): PartKind[] => PART_KINDS.filter(k => KIND_DEPTH[k] <= KIND_DEPTH[deepest]);

const PATHS: readonly FamilyPath[] = ['body', 'mind', 'emotion', 'will'];

/** Match the actual ingredient, never the path of the finished potion. */
export function guideAccepts(w: Way, part: PartDef): boolean {
  switch (w.kind) {
    case 'recipe': return w.ingredients.some(g => g.kind === 'part' && fits(g, part));
    case 'family': return potionPath(part.source) === w.path && part.kind === w.deepest;
    case 'flesh': return part.kind === 'flesh';
    case 'echo': return true;
    case 'fallback': return false;
  }
}

function guideHtml(pages: PotionPage[], discoveries: readonly string[], icons: BookIcons): string {
  const seen = new Set(discoveries.map(id => id.split(':')[0]));
  const sources = [...new Set(PARTS.filter(p => seen.has(p.source)).map(p => p.source))];
  const cards = sources.map(source => {
    const path = potionPath(source);
    const portrait = icons.portrait?.(source);
    const drops = PARTS.filter(p => p.source === source).map(part => {
      const ids = pages.filter(p => p.ways.some(w => guideAccepts(w, part))).map(p => p.potion);
      return `<button type="button" class="recipe-inspect" data-for="${ids.join(' ')}" data-specimen="${esc(partText(part).name)}" title="${esc(partText(part).name)}">${partImg(part.kind, icons, source)}${th(`recipes.guide.${part.kind}` as MessageKey)}</button>`;
    });
    const gift = IMAGINATION_NAMES[source] ? `<small>${th('recipes.guide.gift')}</small>` : '';
    const html = `<li data-source="${esc(source)}">${portrait ? `<img class="specimen" src="${esc(portrait)}" alt="">` : ''}` +
      `<div><b>${esc(lineName(source))}</b>${gift}<div class="traces">${drops.join('')}</div></div></li>`;
    return { path, html };
  });
  const groups = PATHS.map(path => {
    const members = cards.filter(c => c.path === path);
    if (!members.length) return '';
    return `<div data-family="${path}" style="--p:${palCss(`path.${path}.base` as PalToken)}"><h4>${familyChip(path)}</h4><ul>${members.map(c => c.html).join('')}</ul></div>`;
  }).join('');
  return `<section class="chapter field-guide" data-chapter="guide"><h3>${th('recipes.guide.title')}</h3>` +
    `<p class="note">${th('recipes.guide.note')}</p><p class="note">${th('recipes.guide.origin')}</p>${groups}<p class="note" data-undiscovered${groups ? ' hidden' : ''}>${th('recipes.guide.empty')}</p></section>`;
}

/** Use the same result set as the search list, including unions of alternate ways. */
function filterGuide(guide: HTMLElement, ids: Set<string>, searching: boolean, needsParts: boolean): void {
  guide.hidden = searching && !needsParts;
  if (guide.hidden) return;
  for (const drop of guide.querySelectorAll<HTMLElement>('[data-for]')) {
    drop.hidden = searching && !drop.dataset.for!.split(' ').some(id => ids.has(id));
  }
  for (const card of guide.querySelectorAll<HTMLElement>('[data-source]')) {
    card.hidden = !card.querySelector('[data-for]:not([hidden])');
  }
  for (const family of guide.querySelectorAll<HTMLElement>('[data-family]')) {
    family.hidden = !family.querySelector('[data-source]:not([hidden])');
  }
  guide.querySelector<HTMLElement>('[data-undiscovered]')!.hidden = !!guide.querySelector('[data-family]:not([hidden])');
}

function wayHtml(w: Way, icons: BookIcons): string {
  switch (w.kind) {
    case 'recipe': return `<div class="way">${w.ingredients.map(g => inspectIngredient(ingredientHtml(g, icons))).join('<b class="plus" aria-hidden="true">+</b>')}` +
      `${w.patterns ? `<small class="rule">${th(`recipes.patterns.${w.patterns}` as MessageKey)}</small>` : ''}</div>`;
    case 'family': return `<div class="way">${familyChip(w.path)}${inspectIngredient(`<span class="chip part" data-part="${w.deepest}">${familyKinds(w.deepest).map(k => partImg(k, icons, PATH_EXAMPLE[w.path], w.path)).join('')}${th(`recipes.part.${w.deepest}` as MessageKey, { n: 1 })} ${th('recipes.fromFamily', { family: familyName(w.path), n: 1 })}</span>`)}<small class="rule">${th(`recipes.family.${w.deepest}` as MessageKey)}</small></div>`;
    case 'flesh': return `<div class="way">${inspectIngredient(partChip('flesh', w.count, icons))}<small class="rule">${th('recipes.way.flesh')}</small></div>`;
    // the echo is a mixture of two or more paths: each path stands for itself, with the mind part that names it
    case 'echo': return `<div class="way">${PATHS.map(p => inspectIngredient(`<span class="chip part" data-path="${p}">${partImg('mind', icons, PATH_EXAMPLE[p], p)}${familyChip(p)}</span>`)).join('')}<small class="rule">${th('recipes.way.echo')}</small></div>`;
    // the Plain Tonic is anything else: a part of any kind, drawn with each kind's icon
    case 'fallback': return `<div class="way">${inspectIngredient(partChip('any', 1, icons))}<small class="rule">${th('recipes.way.beingFallback')}</small></div>`;
  }
}

function potionHtml(p: PotionPage, icons: BookIcons): string {
  const def = POTIONS[p.potion];
  const ways = p.ways.map(w => wayHtml(w, icons)).join(`<p class="or">${th('recipes.or')}</p>`);
  const effect = esc(potionEffect(p.potion)), stats = potionStatReadout({ potion: p.potion }, true);
  return `<li class="page" data-potion="${p.potion}"${p.ways.some(w => w.kind === 'recipe' ? w.ingredients.some(g => g.kind === 'part') : w.kind !== 'fallback') ? ' data-needs-parts' : ''} style="--p:${palCss(`path.${def.path}.base` as PalToken)}">` +
    `<img class="flask" src="${icons.flask(p.potion)}" alt=""><div class="body"><header><button type="button" class="name recipe-inspect" data-recipe-open>${esc(potionName(p.potion))}</button>${pathChip(def.path)}</header>` +
    `<p class="effect">${stats ?? effect}</p>${stats ? `<p class="effect recipe-full-effect" hidden>${effect}</p>` : ''}<div class="ways">${ways}</div></div></li>`;
}

function mealHtml(m: MealPage, icons: BookIcons): string {
  const def = POTIONS[m.potion];
  const parts = m.parts.map(k => partChip(k, 1, icons)).join(`<b class="plus" aria-hidden="true">${th('recipes.or')}</b>`);
  return `<li class="page" data-potion="${m.potion}" style="--p:${palCss(`path.${def.path}.base` as PalToken)}">` +
    `<img class="flask" src="${icons.flask(m.potion)}" alt=""><div class="body"><header><b class="name">${esc(t(def.name))}</b></header>` +
    `<p class="effect">${esc(t(def.effect))}</p><div class="ways"><div class="way">${parts}</div></div></div></li>`;
}

function takesHtml(k: Takes, icons: BookIcons): string {
  switch (k.kind) {
    case 'part': return partChip(k.part, k.count, icons, k.count > 1 ? ` <small>${th('recipes.takes.distinct')}</small>` : '');
    case 'materials': return `${materialsChip(k.materials, icons)}<small class="rule">${th('recipes.takes.each')}</small>`;
    case 'container': return `<span class="chip container">${icons.container ? `<img src="${icons.container()}" alt="">` : ''}${th('recipes.takes.container')}</span>`;
  }
}

function offeringHtml(o: OfferingPage, icons: BookIcons): string {
  return `<li class="page offering" data-presence="${o.presence}">` +
    `<div class="body"><header><b class="name">${th(PRESENCE_TALK[o.presence].name)}</b></header>` +
    `<div class="ways"><div class="way">${o.takes.map(k => takesHtml(k, icons)).join(`<b class="plus" aria-hidden="true">${th('recipes.or')}</b>`)}</div></div>` +
    `<p class="gives"><em>${th('codex.gives')}</em> ${th(`codex.${o.presence}.gives` as MessageKey)}</p></div></li>`;
}

/** The book's ornament: the practice's book with its flask standing on it, drawn small beside the title (pixel art, palette tokens). */
const ORNAMENT = ['.....pp.', '....bggb', '....bggb', 'dddddddd', 'dppppppd', 'dddddddd'];
const ORNAMENT_INK: Record<string, PalToken> = { d: 'path.mind.dark', b: 'path.mind.base', p: 'bone.paper', g: 'path.mind.glow' };

function ornamentSvg(): string {
  const w = ORNAMENT[0].length, h = ORNAMENT.length;
  const rects = ORNAMENT.flatMap((row, y) => [...row].map((c, x) => (ORNAMENT_INK[c] ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${palCss(ORNAMENT_INK[c])}"/>` : ''))).join('');
  return `<svg class="ornament" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 4}" height="${h * 4}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}

/** Normalization stays in the view: searching never changes recipes or brewing. */
export function potionSearchKey(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

export function recipeSearchMatches(key: string, words: readonly string[]): boolean {
  return words.every(word => key.includes(word));
}

/** Read the same text rendered in full cards, including their collapsed effect and labelled icons. */
function recipeIndex(row: HTMLElement): string {
  const walker = row.ownerDocument.createTreeWalker(row, NodeFilter.SHOW_TEXT);
  const terms: string[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) terms.push(node.textContent ?? '');
  for (const piece of row.querySelectorAll<HTMLElement>('[data-piece], [title]')) terms.push(piece.dataset.piece ?? piece.title);
  return terms.join(' ');
}

/** Wire the shared chapter once after each HUD render; leave meals and offerings alone. */
export function bindRecipeSearch(root: HTMLElement, saved = '', save = (_value: string) => {}): void {
  const panel = root.querySelector<HTMLElement>('.potion-search');
  const input = panel?.querySelector<HTMLInputElement>('input');
  const clear = panel?.querySelector<HTMLButtonElement>('button');
  const empty = root.querySelector<HTMLElement>('.potion-search-empty');
  const list = root.querySelector<HTMLElement>('[data-chapter="potions"] > .pages');
  if (!panel || !input || !clear || !empty || !list) return;
  const rows = [...list.querySelectorAll<HTMLElement>('[data-potion]')]
    .map(row => ({ row, key: potionSearchKey(recipeIndex(row)) }));
  const guide = root.querySelector<HTMLElement>('.field-guide');
  const apply = () => {
    const query = potionSearchKey(input.value);
    const words = query.split(/\s+/);
    const ids = new Set<string>();
    for (const { row, key } of rows) {
      row.hidden = !recipeSearchMatches(key, words);
      if (!row.hidden) ids.add(row.dataset.potion!);
    }
    if (guide) {
      list.classList.toggle('one-result', ids.size === 1);
      filterGuide(guide, ids, !!query, !!list.querySelector('[data-needs-parts]:not([hidden])'));
    }
    empty.textContent = ids.size ? '' : t('recipes.search.empty');
    clear.disabled = !input.value;
    save(input.value);
  };
  panel.addEventListener('keydown', event => {
    if (event.code === 'Escape' && event.target === input && !event.isComposing) {
      event.preventDefault();
      input.blur();
    }
    event.stopPropagation();
  });
  input.addEventListener('input', apply);
  clear.addEventListener('click', () => {
    input.value = '';
    apply();
    input.focus();
  });
  input.value = saved;
  apply();
}

/** Native dialog focus/scroll isolation, without duplicating recipe content or associations. */
export function bindRecipeDetails(root: HTMLElement): void {
  const dialog = root.querySelector<HTMLDialogElement>('.recipe-detail');
  const content = dialog?.querySelector<HTMLElement>('.recipe-detail-content');
  const title = dialog?.querySelector<HTMLElement>('#recipe-detail-title');
  const close = dialog?.querySelector<HTMLButtonElement>('.recipe-detail-close');
  if (!dialog || !content || !title || !close) return;
  let focusBack: HTMLElement | null = null;

  const preview = (ingredient: HTMLElement, piece: HTMLImageElement | null) => {
    content.querySelector('.recipe-piece')?.remove();
    const section = root.ownerDocument.createElement('section');
    section.className = 'recipe-piece';
    const label = root.ownerDocument.createElement('b');
    label.textContent = ingredient.dataset.specimen ?? (piece?.dataset.piece || ingredient.textContent?.trim() || '');
    section.append(label);
    for (const img of piece ? [piece] : ingredient.querySelectorAll<HTMLImageElement>('img')) section.append(img.cloneNode(true));
    for (const chip of content.querySelectorAll('[data-recipe-ingredient]')) chip.removeAttribute('aria-current');
    if (content.contains(ingredient)) ingredient.setAttribute('aria-current', 'true');
    content.prepend(section);
    if (dialog.open) section.scrollIntoView({ block: 'nearest' });
  };

  root.querySelector<HTMLElement>('.card')?.addEventListener('keydown', event => {
    // Let keyboard users activate native controls; the game's window listener handles other keys.
    if (event.key === 'Tab' || (event.target instanceof HTMLElement && event.target.matches('.recipe-inspect') && ['Enter', ' '].includes(event.key))) event.stopPropagation();
  });
  root.querySelector('.card')?.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return;
    const trigger = event.target.closest<HTMLElement>('[data-recipe-open], [data-recipe-ingredient], [data-specimen]');
    const row = event.target.closest<HTMLElement>('[data-chapter="potions"] [data-potion]');
    if (!trigger && !row) return;
    const button = row?.querySelector<HTMLElement>('[data-recipe-open]');
    const selected = trigger?.hasAttribute('data-recipe-ingredient') ? trigger : null;
    const image = event.target.closest<HTMLImageElement>('img[data-piece]');
    content.replaceChildren();
    content.style.removeProperty('--p');
    focusBack = trigger ?? button ?? null;
    if (row && button) {
      title.textContent = button.textContent;
      content.style.setProperty('--p', row.style.getPropertyValue('--p'));
      const clone = row.cloneNode(true) as HTMLElement;
      clone.querySelector('.name')?.remove();
      clone.querySelector('.recipe-full-effect')?.removeAttribute('hidden');
      content.append(...clone.childNodes);
      if (selected) {
        const i = Array.from(row.querySelectorAll('[data-recipe-ingredient]')).indexOf(selected);
        const selection = content.querySelectorAll<HTMLElement>('[data-recipe-ingredient]')[i];
        if (selection) {
          const j = image ? Array.from(selected.querySelectorAll('img')).indexOf(image) : -1;
          preview(selection, j < 0 ? null : selection.querySelectorAll('img')[j]);
        }
      }
    } else if (trigger?.dataset.specimen) {
      title.textContent = trigger.dataset.specimen;
      preview(trigger, image);
    } else return;
    dialog.showModal();
    close.focus();
  });
  content.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return;
    const ingredient = event.target.closest<HTMLElement>('[data-recipe-ingredient]');
    if (ingredient) preview(ingredient, event.target.closest<HTMLImageElement>('img[data-piece]'));
  });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('keydown', event => {
    event.stopPropagation();
    if (event.key === 'Escape') { event.preventDefault(); dialog.close(); }
  });
  dialog.addEventListener('close', () => focusBack?.focus({ preventScroll: true }));
}

export interface RecipeBookPresentation { discoveries?: readonly string[]; nourishmentIcon?: string; both?: boolean }

/** Both books use the same cards; only the original has meals and offerings. */
export function recipeBookHtml(book: RecipeBook, icons: BookIcons, device: Device, presentation: RecipeBookPresentation = {}): string {
  const plant = book.scope === 'plant-mineral';
  const title = plant ? 'recipes.nourishment.title' : 'recipes.title';
  const sub = plant ? 'recipes.nourishment.sub' : 'recipes.sub';
  const ornament = plant && presentation.nourishmentIcon
    ? `<img class="ornament" alt="" width="42" height="42" src="${esc(presentation.nourishmentIcon)}">`
    : ornamentSvg();
  const chapter = (id: string, title: MessageKey, notes: string[], pages: string, controls = '') =>
    `<section class="chapter" data-chapter="${id}"><h3>${th(title)}</h3>${notes.map(n => `<p class="note">${n}</p>`).join('')}${controls}<ul class="pages"${id === 'potions' ? ' id="potion-recipe-pages"' : ''}>${pages}</ul>${controls ? `<p class="potion-search-empty" role="status"></p>` : ''}</section>`;
  return `<div class="card slate"><header>${ornament}<h2>${th(title)}</h2><small>${th(sub)} · <span data-recipe-controls>${th(forDevice('recipes.close', device))}</span>${presentation.both ? `<span data-recipe-switch${device === 'touch' ? ' hidden' : ''}> · ${th('recipes.switchBooks')}</span>` : ''}</small>` +
    `<button type="button" class="close" data-act="inventory" aria-label="${th('inv.closeLabel')}">✕</button></header>` +
    chapter('potions', 'recipes.ch.potions', [
      th('recipes.note.alembic', { bulb: book.bulb, brews: book.brews }),
      ...(plant ? [] : [th('recipes.note.order')]),
      th('recipes.note.ice', { ice: materialName(ICE) }),
    ], book.potions.map(p => potionHtml(p, icons)).join(''),
      `<div class="potion-search"><label><span>${th('recipes.search.label')}</span><input type="search" autocomplete="off" spellcheck="false" aria-controls="potion-recipe-pages"></label><button type="button" disabled>${th('recipes.search.clear')}</button></div>`) +
    (plant ? '' : guideHtml(book.potions, presentation.discoveries ?? [], icons) + chapter('meals', 'recipes.ch.meals', [th('recipes.note.kitchen', { cooks: book.cooks })], book.meals.map(m => mealHtml(m, icons)).join('')) +
    chapter('offerings', 'recipes.ch.offerings', [th('recipes.note.offerings')], book.offerings.map(o => offeringHtml(o, icons)).join(''))) +
    `</div><dialog class="recipe-detail" aria-labelledby="recipe-detail-title"><div class="card slate"><header><h2 id="recipe-detail-title"></h2><button type="button" class="close recipe-detail-close" aria-label="${th('inv.closeLabel')}">✕</button></header><div class="recipe-detail-content"></div></div></dialog>`;
}

/** What the book's key does to the screen: open it on the book, or close it when the book is what it shows. */
export function recipesKeyOutcome(screenOpen: boolean, tab: string): 'open' | 'close' {
  return screenOpen && tab === 'recipes' ? 'close' : 'open';
}

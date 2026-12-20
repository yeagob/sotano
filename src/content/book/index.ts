import { rootsLayout } from '../../game/roots-book';
import { FINALE_PAGE, compactLiteraryPages, roundForSource, type LiteraryRound } from './literary-layout';
import { practicePages } from './practice-guide';
import { achievementPages, GUIDE_FIRST } from './achievement-guide';
// The Roots' book: two JSON files, one per language, loaded and validated at start
// (docs/design/built/levels/roots/BOOK-DATA.md). The validator is pure: it takes the parsed files
// and what they refer to, and lists every problem before it throws. Nothing falls back silently.

import bookEn from './book.en.json';
import bookEs from './book.es.json';
import { EN, type MessageKey } from '../../i18n/locales/en';
import { ES } from '../../i18n/locales/es';
import { LESSON_CONTROLS } from '../../input/labels';
import { knownImageIds } from './images';
import { elderMessageCount } from '../presences/elder-story';

export type Lang = 'en' | 'es';

/** The visual end card is a normal editable spread, not a story the Elder can read. */
export const BOOK_END_PAGE = 'book-end';

/** The eleven rooms of the Roots that carry panels (their template ids). */
export const ROOM_KEYS = [
  'roots-hall', 'roots-step', 'roots-dig', 'roots-mend', 'roots-pit', 'roots-bridge',
  'roots-seal', 'roots-crates', 'roots-spring', 'roots-gift', 'roots-door',
] as const;
export type RoomKey = (typeof ROOM_KEYS)[number];

export const SIDES = ['north', 'south'] as const;
export type Side = (typeof SIDES)[number];

/** The actions a key cap can draw (BOOK-DATA §5). */
export const KEY_ACTIONS = ['move', 'jump', 'cast', 'polarity', 'place', 'throw', 'bomb', 'drink', 'inventory', 'map'] as const;
export type KeyAction = (typeof KEY_ACTIONS)[number];

/** The actions a `{placeholder}` may name: the lesson controls, plus drink (BOOK-DATA §3). */
export type PlaceholderAction = (typeof LESSON_CONTROLS)[number] | 'drink';
export const PLACEHOLDER_ACTIONS: readonly PlaceholderAction[] = [...new Set<PlaceholderAction>([...LESSON_CONTROLS, 'drink'])];

export type ImageId = string;

/** Every panel carries a small id: its page number, room and side (BOOK-DATA §2, `panelIdOf`). */
export interface LessonPanel {
  readonly id: string;
  readonly layout: 'lesson';
  readonly title: string;
  readonly text: string;
  readonly image: ImageId;
  readonly key?: KeyAction;
}

export interface PlatePanel {
  readonly id: string;
  readonly layout: 'plate';
  readonly title: string;
  readonly subtitle: string;
  readonly text: string;
  readonly image: ImageId;
  readonly note?: string;
}

export interface ProsePanel {
  readonly id: string;
  readonly layout: 'prose';
  readonly text: string;
}

/** Someone else's words, on a book page only (BOOK-DATA §2b, PANELS §4b). `text` is the quotation in its own language. */
export interface QuotePanel {
  readonly id: string;
  readonly layout: 'quote';
  readonly text: string;
  readonly author: string;
  readonly work: string;
  readonly publisher?: string;
  readonly year?: number;
  readonly lang: Lang;
}

/** A picture alone, with an optional caption line under it: no title, no text. Any page, any image id. */
export interface ImagePanel {
  readonly id: string;
  readonly layout: 'image';
  readonly image: ImageId;
  readonly caption?: string;
}

/** The book's title, alone on its slab: a book page's title page (`book-title`). Text only, a budget of 40. */
export interface TitlePanel {
  readonly id: string;
  readonly layout: 'title';
  readonly text: string;
}

/**
 * An empty slab: plain stone, the frame and the mason's mark, no words. Never in a file: `panelAt` returns it for a
 * slot a `blank` page leaves out (PROLOGUE: a blank page shows empty slabs, not the page 1 panels).
 */
export interface BlankPanel {
  readonly id: string;
  readonly layout: 'blank';
}

export type Panel = LessonPanel | PlatePanel | ProsePanel | QuotePanel | ImagePanel | TitlePanel | BlankPanel;

/** The layouts a file may hold: every panel layout except `blank`, which only `panelAt` makes. */
export type FileLayout = Exclude<Panel['layout'], 'blank'>;

export type Slot = Partial<Record<Side, Panel>>;

/** The remembered panels of the easy layout, by room and side (EASY-LAYOUT §4, BOOK-DATA §2). */
export type EasyPanels = Partial<Record<RoomKey, Slot>>;

/** The layout the Roots are carved in: the teaching layout on page 1, the easy layout from page 2 (EASY-LAYOUT §1). */
export type BookLayout = 'teaching' | 'easy';
const BOOK_LAYOUTS: readonly BookLayout[] = ['teaching', 'easy'];

export interface BookPage {
  readonly id: string;
  readonly kind: 'tutorial' | 'book';
  /** A book page whose slots it leaves out show empty slabs, not the page 1 panels (book-title, book-epigraph...). */
  readonly blank?: true;
  readonly panels: Partial<Record<RoomKey, Slot>>;
}

export interface Book {
  readonly version: 1;
  readonly language: Lang;
  readonly pages: readonly BookPage[];
  /** The remembered panels, optional on the file (BOOK-DATA §2). Only the easy layout reads them. */
  readonly easy?: EasyPanels;
}

export interface BookPair {
  readonly en: Book;
  readonly es: Book;
}

/** What the files refer to, passed in so the validator stays pure. */
export interface BookRefs {
  /** Every image id that may be used (images.ts `knownImageIds`; file existence is checked elsewhere). */
  readonly images: ReadonlySet<string>;
  /** The message text of a key in a language, or `undefined` when the catalog lacks it. */
  readonly message: (lang: Lang, key: string) => string | undefined;
}

export class BookValidationError extends Error {
  readonly problems: readonly string[];

  constructor(problems: readonly string[]) {
    super(`The book does not validate (${problems.length} problem${problems.length === 1 ? '' : 's'}):\n- ${problems.join('\n- ')}`);
    this.name = 'BookValidationError';
    this.problems = problems;
  }
}

/** The real catalogs as the validator's `message` reference. */
export function bookMessage(lang: Lang, key: string): string | undefined {
  const message = (lang === 'en' ? EN : ES).messages[key as MessageKey];
  return typeof message === 'string' ? message : undefined;
}

/** The references of the shipped book: the real image ids and the real catalogs. */
export function bookRefs(): BookRefs {
  return { images: knownImageIds(), message: bookMessage };
}

// ── the layouts and their budgets (BOOK-DATA §2, PANELS §5) ──

type Layout = FileLayout;

/** The fields each layout requires and allows (BOOK-DATA §2). Exported for the book editor (tools/book-editor). */
export const LAYOUTS: Record<Layout, { required: readonly string[]; optional: readonly string[] }> = {
  lesson: { required: ['id', 'title', 'text', 'image'], optional: ['key'] },
  plate: { required: ['id', 'title', 'subtitle', 'text', 'image'], optional: ['note'] },
  prose: { required: ['id', 'text'], optional: [] },
  quote: { required: ['id', 'text', 'author', 'work', 'lang'], optional: ['publisher', 'year'] },
  image: { required: ['id', 'image'], optional: ['caption'] },
  title: { required: ['id', 'text'], optional: [] },
};

/**
 * The caption under a picture: one line at the slab's small text size (the image layout's caption shrinks from 24 to 20 px,
 * bold sans). At 0.6 em a glyph, 60 characters are 720 px at 20 px, inside the 816 px line.
 */
export const IMAGE_CAPTION_BUDGET = 60;

/** The book's title on its title page, drawn large on the slab (PROLOGUE script: one field, 40 characters). */
export const TITLE_BUDGET = 40;

/** Characters per text field, counted with each placeholder at its longest label. Exported for the book editor. */
export const BUDGET: Record<Layout, Partial<Record<string, number>>> = {
  lesson: { title: 26, text: 240 },
  plate: { title: 24, subtitle: 30, text: 220, note: 30 },
  prose: { text: 320 },
  quote: { text: 440, author: 40, work: 48, publisher: 32 },
  image: { caption: IMAGE_CAPTION_BUDGET },
  title: { text: TITLE_BUDGET },
};

/** The author's final paragraph has an extra line; its original panel remains editable. */
export function bookFieldBudget(layout: Layout, field: string, pageId?: unknown, room?: string, side?: string): number | undefined {
  return pageId === FINALE_PAGE && room === 'roots-hall' && side === 'north' && layout === 'prose' && field === 'text'
    ? 360 : BUDGET[layout][field];
}

/** The source line of a quote as drawn ("Work · Publisher, Year", PANELS §4b). */
const QUOTE_SOURCE_BUDGET = 60;
/** The translation note of a quote, a message key in both catalogues (PANELS §4b). */
export const QUOTE_NOTE_KEY = 'book.quote.translated';
const QUOTE_NOTE_BUDGET = 24;
/** The earliest year a quotation's edition may carry. The latest is the current year. */
const QUOTE_YEAR_FROM = 1000;

const KEYCAP_BUDGET = 14;
const KEYCAP_PARTS = ['key', 'pad', 'touch', 'verb'] as const;
const DEVICE_PARTS = ['key', 'pad', 'touch'] as const;
const PAGE_FIELDS: readonly string[] = ['id', 'kind', 'blank', 'panels'];
const TOP_FIELDS: readonly string[] = ['version', 'language', 'pages', 'easy'];
const PAGE_ID = /^[a-z0-9-]+$/;
const ROOM_SET: ReadonlySet<string> = new Set<string>(ROOM_KEYS);
const SIDE_SET: ReadonlySet<string> = new Set<string>(SIDES);
const LANGS: readonly Lang[] = ['en', 'es'];

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isLayout = (v: unknown): v is Layout => typeof v === 'string' && Object.hasOwn(LAYOUTS, v);
const isKeyAction = (v: unknown): v is KeyAction => typeof v === 'string' && (KEY_ACTIONS as readonly string[]).includes(v);
const isPlaceholder = (v: string): v is PlaceholderAction => (PLACEHOLDER_ACTIONS as readonly string[]).includes(v);
const isLang = (v: unknown): v is Lang => typeof v === 'string' && (LANGS as readonly string[]).includes(v);
const isYear = (v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= QUOTE_YEAR_FROM && v <= new Date().getFullYear();
const show = (v: unknown): string => JSON.stringify(v) ?? String(v);
const length = (s: string) => [...s].length;

/** Semantic slugs for authored tutorial panels, keyed by their stable location ID. */
const PANEL_IDS: Readonly<Record<string, string>> = {
  '1-hall-s': '1-doubt-s',
  '1-step-s': '1-place-jump-s',
  '1-dig-n': '1-behind-wall-n',
  '1-dig-s': '1-break-wall-s',
  '1-mend-n': '1-potions-n',
  '1-pit-n': '1-build-n',
  '1-pit-s': '1-imagination-s',
  '1-bridge-n': '1-map-n',
  '1-bridge-s': '1-minimap-s',
  '1-seal-n': '1-keys-bombs-n',
  '1-seal-s': '1-negative-bombs-s',
  '1-crates-n': '1-positive-bombs-n',
  '1-crates-s': '1-crate-loot-s',
  '1-spring-n': '1-kick-throw-n',
  '1-gift-s': '1-practices-s',
  '1-door-n': '1-return-n',
  '1-door-s': '1-descent-s',
  '2-hall-n': '2-potions-n',
  '2-hall-s': '2-being-parts-s',
  '2-step-n': '2-cook-meal-n',
  '2-step-s': '2-alembic-s',
  '2-dig-n': '2-ingredients-n',
  '2-mend-s': '2-consume-s',
  '2-pit-s': '2-active-hand-s',
  '2-bridge-s': '2-allied-projections-s',
  '2-seal-n': '2-alchemy-n',
  '2-crates-n': '2-recipe-book-n',
  '2-spring-n': '2-nourishment-n',
  '2-gift-s': '2-ally-gifts-s',
  '2-door-n': '2-beyond-the-roots-n',
  '2-door-s': '2-light-meal-s',
  '2-dig-s': '2-heart-red-s',
  '2-mend-n': '2-heart-blue-n',
  '2-pit-n': '2-heart-black-n',
  '2-bridge-n': '2-heart-stone-n',
  '2-seal-s': '2-heart-star-s',
  '2-crates-s': '2-heart-berserker-s',
  '2-spring-s': '2-heart-blood-s',
  '2-gift-n': '2-hearty-meal-n',
  '4-bridge-n': '4-celestial-realms-n',
  '4-crates-n': '4-distant-lands-n',
  '4-gift-n': '4-updraft-return-n',
};

/** Canonical ID for a stable panel slot. Unlisted slots retain the page-room-side ID (BOOK-DATA §2). */
export function panelIdOf(page: number, room: RoomKey, side: Side): string {
  const slot = `${page}-${room.slice('roots-'.length)}-${side === 'north' ? 'n' : 's'}`;
  return PANEL_IDS[slot] ?? slot;
}

/** The id a remembered panel must carry: `easy`, its room without `roots-`, and `n` or `s` (EASY-LAYOUT §4). */
export function easyPanelIdOf(room: RoomKey, side: Side): string {
  return `easy-${room.slice('roots-'.length)}-${side === 'north' ? 'n' : 's'}`;
}

/**
 * The source line of a quote as the panel draws it: "Work · Publisher, Year", with the publisher and the year
 * only when they are given (PANELS §4b).
 */
export function quoteSource(q: { readonly work: string; readonly publisher?: string; readonly year?: number }): string {
  const head = q.publisher === undefined ? q.work : `${q.work} · ${q.publisher}`;
  return q.year === undefined ? head : `${head}, ${q.year}`;
}

/** The longest label a control has on any device in a language (BOOK-DATA §3). */
function longestLabel(refs: BookRefs, lang: Lang, action: string): string | undefined {
  let longest: string | undefined;
  for (const part of DEVICE_PARTS) {
    const label = refs.message(lang, `controls.${action}.${part}`);
    if (label !== undefined && (longest === undefined || length(label) > length(longest))) longest = label;
  }
  return longest;
}

/** The text's length with each valid placeholder replaced by its longest label, or undefined if one has none. */
function measured(refs: BookRefs, lang: Lang, text: string): number | undefined {
  let complete = true;
  const filled = text.replace(/\{([^{}]*)\}/g, (all: string, name: string) => {
    const label = isPlaceholder(name) ? longestLabel(refs, lang, name) : undefined;
    if (label === undefined) { complete = false; return all; }
    return label;
  });
  return complete ? length(filled) : undefined;
}

/**
 * A text's length as the validator counts it, each `{placeholder}` at its longest label in `lang`, or undefined when a
 * placeholder has no label. The book editor shows it as the field's counter.
 */
export function measuredLength(lang: Lang, text: string, refs: BookRefs = bookRefs()): number | undefined {
  return measured(refs, lang, text);
}

function checkText(where: string, field: string, text: string, problems: string[]) {
  if (text.length === 0) problems.push(`${where}: "${field}" is empty`);
  if (/[<>]/.test(text)) problems.push(`${where}: "${field}" contains markup (< or >)`);
  if (text !== text.trim()) problems.push(`${where}: "${field}" has a leading or trailing space`);
  if (/ {2}/.test(text)) problems.push(`${where}: "${field}" has a double space`);
}

function checkPlaceholders(where: string, lang: Lang, text: string, refs: BookRefs, problems: string[]) {
  if (/[{}]/.test(text.replace(/\{[^{}]*\}/g, ''))) problems.push(`${where}: malformed placeholder (braces must hold one action name)`);
  for (const match of text.matchAll(/\{([^{}]*)\}/g)) {
    const name = match[1];
    if (!isPlaceholder(name)) problems.push(`${where}: unknown placeholder {${name}}`);
    else if (longestLabel(refs, lang, name) === undefined) problems.push(`${where}: no ${lang} label for {${name}}`);
  }
}

function checkKeyCaps(where: string, lang: Lang, action: KeyAction, refs: BookRefs, problems: string[]) {
  for (const part of KEYCAP_PARTS) {
    const key = `keycap.${action}.${part}`;
    const label = refs.message(lang, key);
    if (label === undefined) problems.push(`${where}: message ${key} is missing in ${lang}`);
    else if (length(label) > KEYCAP_BUDGET) problems.push(`${where}: ${key} is ${length(label)} characters, the key cap budget is ${KEYCAP_BUDGET}`);
  }
}

function checkPanel(where: string, lang: Lang, pageKind: unknown, raw: unknown, refs: BookRefs, problems: string[],
  pageId?: unknown, room?: string, side?: string) {
  if (!isRecord(raw)) { problems.push(`${where}: the panel is not an object`); return; }
  const layout = raw.layout;
  if (!isLayout(layout)) { problems.push(`${where}: unknown layout ${show(layout)}`); return; }
  if (layout === 'quote' && pageKind !== 'book') problems.push(`${where}: a quote is only allowed on a book page`);
  const spec = LAYOUTS[layout];
  for (const field of Object.keys(raw)) {
    if (field !== 'layout' && !spec.required.includes(field) && !spec.optional.includes(field)) {
      problems.push(`${where}: "${field}" is not a field of a ${layout} panel`);
    }
  }
  for (const field of spec.required) {
    if (raw[field] === undefined) problems.push(`${where}: "${field}" is missing`);
  }
  for (const field of [...spec.required, ...spec.optional]) {
    const value = raw[field];
    if (value === undefined) continue;
    if (field === 'key') {
      if (!isKeyAction(value)) problems.push(`${where}: key ${show(value)} is not an action with a key cap`);
      else if (layout === 'lesson') checkKeyCaps(where, lang, value, refs, problems);
      continue;
    }
    if (field === 'year') {
      if (!isYear(value)) problems.push(`${where}: year must be a whole number from ${QUOTE_YEAR_FROM} to ${new Date().getFullYear()}, is ${show(value)}`);
      continue;
    }
    if (field === 'lang') {
      if (!isLang(value)) problems.push(`${where}: lang ${show(value)} is not a shipped language (${LANGS.join(', ')})`);
      continue;
    }
    if (typeof value !== 'string') { problems.push(`${where}: "${field}" must be a string`); continue; }
    checkText(where, field, value, problems);
    if (field === 'image') {
      if (value.startsWith('training/') && !value.startsWith(`training/${lang}/`)) problems.push(`${where}: training capture must match its language`);
      if (!refs.images.has(value)) problems.push(`${where}: image "${value}" does not resolve`);
      continue;
    }
    if (field === 'text' && (layout === 'lesson' || layout === 'plate')) {
      checkPlaceholders(where, lang, value, refs, problems);
    } else if (/[{}]/.test(value)) {
      problems.push(`${where}: "${field}" has braces; placeholders are only allowed in lesson and plate text`);
    }
    const training = layout === 'lesson' && typeof raw.image === 'string' && raw.image.startsWith('training/');
    const budget = training && field === 'text' ? 185
      : raw.id === '2-potion-effects-s' && field === 'text' ? 225
      : raw.id === '2-potion-effects-s' && field === 'title' ? 24
      : raw.id === '2-recipe-book-n' && field === 'title' ? 24
      : bookFieldBudget(layout, field, pageId, room, side);
    const count = budget === undefined ? undefined : measured(refs, lang, value);
    if (budget !== undefined && count !== undefined && count > budget) {
      problems.push(`${where}: "${field}" is ${count} characters with the longest labels, the budget is ${budget}`);
    }
  }
  if (layout === 'quote' && typeof raw.work === 'string' && typeof raw.author === 'string') {
    const publisher = typeof raw.publisher === 'string' ? raw.publisher : undefined;
    const year = isYear(raw.year) ? raw.year : undefined;
    const source = quoteSource({ work: raw.work, publisher, year });
    if (length(source) > QUOTE_SOURCE_BUDGET) {
      problems.push(`${where}: the source line "${source}" is ${length(source)} characters, the budget is ${QUOTE_SOURCE_BUDGET}`);
    }
  }
}

/** The translation note of a quote (book.quote.translated) must exist in both languages within its budget. */
function checkQuoteNote(refs: BookRefs, problems: string[]) {
  for (const lang of LANGS) {
    const note = refs.message(lang, QUOTE_NOTE_KEY);
    if (note === undefined) problems.push(`message ${QUOTE_NOTE_KEY} is missing in ${lang}`);
    else if (length(note) > QUOTE_NOTE_BUDGET) {
      problems.push(`${QUOTE_NOTE_KEY} is ${length(note)} characters in ${lang}, the budget is ${QUOTE_NOTE_BUDGET}`);
    }
  }
}

/** A panel's id is its position (page, room, side) and unique in the file. A missing or non-text id is reported by checkPanel. */
function checkPanelId(where: string, page: number, room: RoomKey, side: Side, raw: unknown, seen: Set<string>, problems: string[]) {
  const id = isRecord(raw) ? raw.id : undefined;
  if (typeof id !== 'string') return;
  const expected = panelIdOf(page, room, side);
  if (id !== expected) problems.push(`${where}: id "${id}" must be "${expected}" (its page, room and side)`);
  if (seen.has(id)) problems.push(`${where}: id "${id}" is not unique in the file`);
  seen.add(id);
}

/**
 * The remembered panels (EASY-LAYOUT §4, BOOK-DATA §6 rule 11): room, then side, then a panel held to the rules of a
 * panel on a tutorial page. The layout is `easy`, so a quote is refused; the id is `easy-<room>-<side>`, unique in the file.
 */
function checkEasy(lang: Lang, raw: unknown, refs: BookRefs, panelIds: Set<string>, problems: string[]) {
  const where = `${lang}: easy`;
  if (!isRecord(raw)) { problems.push(`${where} must be an object of rooms, each holding north and/or south panels`); return; }
  for (const room of Object.keys(raw)) {
    if (!ROOM_SET.has(room)) { problems.push(`${where}: unknown room "${room}"`); continue; }
    const slot = raw[room];
    if (!isRecord(slot)) { problems.push(`${where} ${room} must hold north and/or south panels`); continue; }
    if (Object.keys(slot).length === 0) problems.push(`${where} ${room} has no panel`);
    for (const side of Object.keys(slot)) {
      if (!SIDE_SET.has(side)) { problems.push(`${where} ${room}: unknown side "${side}"`); continue; }
      const at = `${where} ${room} ${side}`;
      const panel = slot[side];
      checkPanel(at, lang, 'easy', panel, refs, problems);
      const id = isRecord(panel) ? panel.id : undefined;
      if (typeof id !== 'string') continue;
      const expected = easyPanelIdOf(room as RoomKey, side as Side);
      if (id !== expected) problems.push(`${at}: id "${id}" must be "${expected}" (its room and side)`);
      if (panelIds.has(id)) problems.push(`${at}: id "${id}" is not unique in the file`);
      panelIds.add(id);
    }
  }
}

function checkFile(lang: Lang, raw: unknown, refs: BookRefs, problems: string[]) {
  const file = `book.${lang}.json`;
  if (!isRecord(raw)) { problems.push(`${file}: the file is not an object`); return; }
  for (const field of Object.keys(raw)) {
    if (!TOP_FIELDS.includes(field)) problems.push(`${lang}: unknown top-level field "${field}"`);
  }
  if (raw.version !== 1) problems.push(`${lang}: version must be 1, is ${show(raw.version)}`);
  if (raw.language !== lang) problems.push(`${file}: language must be "${lang}", is ${show(raw.language)}`);
  // The panel ids of the file, the pages' and the remembered ones: one set, so no two panels share an id.
  const panelIds = new Set<string>();
  if (raw.easy !== undefined) checkEasy(lang, raw.easy, refs, panelIds, problems);
  if (!Array.isArray(raw.pages) || raw.pages.length === 0) {
    problems.push(`${lang}: pages must be a list with at least one page`);
    return;
  }
  const seenIds = new Set<string>();
  const state = { seenBook: false, panelIds };
  raw.pages.forEach((page: unknown, index: number) => checkPage(lang, index, page, refs, problems, seenIds, state));
}

function checkPage(
  lang: Lang, index: number, page: unknown, refs: BookRefs, problems: string[],
  seenIds: Set<string>, state: { seenBook: boolean; panelIds: Set<string> },
) {
  const number = index + 1;
  const head = `${lang}: page ${number}`;
  if (!isRecord(page)) { problems.push(`${head}: the page is not an object`); return; }
  for (const field of Object.keys(page)) {
    if (!PAGE_FIELDS.includes(field)) problems.push(`${head}: unknown field "${field}"`);
  }
  const id = page.id;
  if (typeof id !== 'string' || !PAGE_ID.test(id)) problems.push(`${head}: id ${show(id)} must match ^[a-z0-9-]+$`);
  else if (seenIds.has(id)) problems.push(`${head}: id "${id}" is not unique`);
  else seenIds.add(id);
  const where = `${head} "${String(id)}"`;
  if (page.kind !== 'tutorial' && page.kind !== 'book') problems.push(`${where}: kind must be "tutorial" or "book", is ${show(page.kind)}`);
  if (index === 0 && page.kind !== 'tutorial') problems.push(`${where}: page 1 must be a tutorial page`);
  if (page.kind === 'tutorial' && state.seenBook) problems.push(`${where}: a tutorial page follows a book page`);
  if (page.kind === 'book') state.seenBook = true;
  if (page.blank !== undefined && (page.blank !== true || page.kind !== 'book')) {
    problems.push(`${where}: blank must be true, and only on a book page`);
  }
  if (!isRecord(page.panels)) { problems.push(`${where}: panels must be an object`); return; }
  const panels = page.panels;
  for (const room of Object.keys(panels)) {
    if (!ROOM_SET.has(room)) { problems.push(`${where}: unknown room "${room}"`); continue; }
    const slot = panels[room];
    if (!isRecord(slot)) { problems.push(`${where}: ${room} must hold north and/or south panels`); continue; }
    if (Object.keys(slot).length === 0) problems.push(`${where}: ${room} has no panel`);
    for (const side of Object.keys(slot)) {
      if (!SIDE_SET.has(side)) { problems.push(`${where}: ${room}: unknown side "${side}"`); continue; }
      const at = `${where} ${room} ${side}`;
      checkPanel(at, lang, page.kind, slot[side], refs, problems, page.id, room, side);
      checkPanelId(at, number, room as RoomKey, side as Side, slot[side], state.panelIds, problems);
    }
  }
  if (index === 0) {
    for (const room of ROOM_KEYS) {
      for (const side of SIDES) {
        if (slotOf(panels, room, side) === undefined) problems.push(`${where}: page 1 has no panel for ${room} ${side}`);
      }
    }
  }
}

/** The panel at a room and side of a raw `panels` object, or undefined. */
function slotOf(panels: Record<string, unknown>, room: string, side: string): unknown {
  const slot = panels[room];
  return isRecord(slot) ? slot[side] : undefined;
}

/** The two files must have the same shape: same pages, ids and kinds, same slots, layouts, images, keys and fields. */
function checkShape(en: unknown, es: unknown, problems: string[]) {
  const pagesEn = isRecord(en) && Array.isArray(en.pages) ? en.pages : undefined;
  const pagesEs = isRecord(es) && Array.isArray(es.pages) ? es.pages : undefined;
  if (!pagesEn || !pagesEs) return;
  if (pagesEn.length !== pagesEs.length) {
    problems.push(`the languages differ in page count: en ${pagesEn.length}, es ${pagesEs.length}`);
  }
  const count = Math.min(pagesEn.length, pagesEs.length);
  for (let index = 0; index < count; index++) {
    const a = pagesEn[index];
    const b = pagesEs[index];
    if (!isRecord(a) || !isRecord(b)) continue;
    const head = `page ${index + 1}`;
    if (a.id !== b.id) problems.push(`${head}: id is ${show(a.id)} in en and ${show(b.id)} in es`);
    if (a.kind !== b.kind) problems.push(`${head}: kind is ${show(a.kind)} in en and ${show(b.kind)} in es`);
    if (a.blank !== b.blank) problems.push(`${head}: blank is ${show(a.blank)} in en and ${show(b.blank)} in es`);
    const panelsA = isRecord(a.panels) ? a.panels : {};
    const panelsB = isRecord(b.panels) ? b.panels : {};
    for (const room of ROOM_KEYS) {
      for (const side of SIDES) {
        checkSlotShape(`${head} ${room} ${side}`, slotOf(panelsA, room, side), slotOf(panelsB, room, side), problems);
      }
    }
  }
}

/** One panel must have the same shape in both languages: the same fields and the same facts (BOOK-DATA §6 rule 9). */
function checkSlotShape(where: string, slotA: unknown, slotB: unknown, problems: string[]) {
  if (slotA === undefined || slotB === undefined) {
    if (slotA !== slotB) problems.push(`${where}: the slot is filled in ${slotA === undefined ? 'es' : 'en'} only`);
    return;
  }
  if (!isRecord(slotA) || !isRecord(slotB)) return;
  const fieldsA = Object.keys(slotA).sort();
  const fieldsB = Object.keys(slotB).sort();
  if (fieldsA.join(',') !== fieldsB.join(',')) {
    problems.push(`${where}: fields differ: en [${fieldsA.join(', ')}], es [${fieldsB.join(', ')}]`);
    return;
  }
  // The facts: the layout, the id, the image, the key, and a quotation's author, work, publisher, year and language.
  for (const field of ['layout', 'id', 'image', 'key', 'author', 'work', 'publisher', 'year', 'lang'] as const) {
    if (field === 'image' && typeof slotA.image === 'string' && typeof slotB.image === 'string'
      && slotA.image.startsWith('training/en/') && slotB.image === slotA.image.replace('training/en/', 'training/es/')) continue;
    if (slotA[field] !== slotB[field]) problems.push(`${where}: ${field} is ${show(slotA[field])} in en and ${show(slotB[field])} in es`);
  }
}

/** The remembered panels must sit in the same slots, with the same facts, in both languages (BOOK-DATA §6 rule 11). */
function checkEasyShape(en: unknown, es: unknown, problems: string[]) {
  const easyEn = isRecord(en) && isRecord(en.easy) ? en.easy : {};
  const easyEs = isRecord(es) && isRecord(es.easy) ? es.easy : {};
  for (const room of ROOM_KEYS) {
    for (const side of SIDES) {
      checkSlotShape(`easy ${room} ${side}`, slotOf(easyEn, room, side), slotOf(easyEs, room, side), problems);
    }
  }
}

/**
 * Checks both book files against the rules of BOOK-DATA §6 and returns them typed. Every problem is
 * collected; if there is any, throws a BookValidationError that lists all of them.
 */
export function validateBook(en: unknown, es: unknown, refs: BookRefs): BookPair {
  const problems: string[] = [];
  checkFile('en', en, refs, problems);
  checkFile('es', es, refs, problems);
  checkShape(en, es, problems);
  checkEasyShape(en, es, problems);
  checkQuoteNote(refs, problems);
  if (problems.length > 0) throw new BookValidationError(problems);
  // The checks above prove the shape; the cast only gives it the type.
  return { en: en as Book, es: es as Book };
}

let checked: BookPair | undefined;

/** The book of a language. Validates both shipped files on first use; throws if either is broken. */
export function loadBook(lang: Lang): Book {
  checked ??= validateBook(bookEn, bookEs, bookRefs());
  return checked[lang];
}

const readingBooks = new WeakMap<Book, Book>();

export function literaryRounds(book: Book): readonly LiteraryRound[] {
  return compactLiteraryPages(book, rootsLayout().ring.map(room => BOOK_SLOT_MAP[room as RoomKey]), panelIdOf);
}

export function literaryRoundNumber(rounds: readonly LiteraryRound[], source: number): number {
  return roundForSource(rounds, source);
}


/** Shared reading order for the walls, gallery and editor. Only the authored book is persisted. */
export function readingBook(book: Book): Book {
  const cached = readingBooks.get(book);
  if (cached) return cached;
  const pages = literaryRounds(book).map(round => round.page);
  const at = Math.min(GUIDE_FIRST - 1, pages.length);
  const result = { ...book, pages: [...pages.slice(0, at), ...achievementPages(book.language), ...practicePages(book.language), ...pages.slice(at)] };
  readingBooks.set(book, result);
  return result;
}

/** The text fields a panel carries, in the order they are read. */
const TEXT_FIELDS = ['title', 'subtitle', 'text', 'note', 'caption'] as const;

/** The blocks of a page in reading order, in one language: one block per panel (room by room, north before south), each with
 *  its text fields in order (title, subtitle, text, note, caption). Placeholders stay as written; the reader fills them with
 *  the device's labels. The Elder reads one block per confirm (ELDER.md); the same data the walls draw. */
export function bookPageBlocks(lang: Lang, id: string): string[][] {
  const page = loadBook(lang).pages.find(p => p.id === id);
  const blocks: string[][] = [];
  for (const slot of Object.values(page?.panels ?? {})) {
    for (const side of SIDES) {
      const panel = slot?.[side] as unknown as Record<string, unknown> | undefined;
      if (!panel) continue;
      const fields = TEXT_FIELDS.map(field => panel[field]).filter((value): value is string => typeof value === 'string' && value !== '');
      if (fields.length > 0) blocks.push(fields);
    }
  }
  return blocks;
}

/** The sentences of one text: a sentence ends at . ! ? or … followed by a space (or at the end of the text). */
function sentencesOf(text: string): string[] {
  return text.split(/(?<=[.!?…])\s+/).map(s => s.trim()).filter(s => s !== '');
}

/** The sentences of a page in one language, in reading order: the text fields of its panels, room by room, north before south
 *  (the order of `bookPageBlocks`), each field cut into sentences. The Elder's messages are made from these (ELDER.md). */
export function bookPageSentences(lang: Lang, id: string): string[] {
  const page = loadBook(lang).pages.find(p => p.id === id);
  const out: string[] = [];
  for (const slot of Object.values(page?.panels ?? {})) {
    for (const side of SIDES) {
      const panel = slot?.[side] as unknown as Record<string, unknown> | undefined;
      if (!panel) continue;
      for (const field of TEXT_FIELDS) {
        const value = panel[field];
        if (typeof value === 'string' && value !== '') out.push(...sentencesOf(value));
      }
    }
  }
  return out;
}

/** The messages of a page in one language for the Elder: its sentences, cut into `count` runs of consecutive sentences as
 *  equal as possible. Each message is one run, joined by spaces. `count` must not exceed the page's sentences (elderPageMessages). */
export function bookPageMessages(lang: Lang, id: string, count: number): string[] {
  const sentences = bookPageSentences(lang, id);
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const from = Math.floor((i * sentences.length) / count);
    const to = Math.floor(((i + 1) * sentences.length) / count);
    out.push(sentences.slice(from, to).join(' '));
  }
  return out;
}

/** The number of messages a page gives the Elder (3 to 7, ELDER.md), the same in both languages: the fewer sentences of the two
 *  languages decide it. Undefined when the page cannot give three messages. */
export function elderPageMessages(id: string): number | undefined {
  if (id === BOOK_END_PAGE) return undefined;
  return elderMessageCount([bookPageSentences('en', id).length, bookPageSentences('es', id).length]);
}

/** The pages the Elder may read (ELDER.md): every page of the book's two files, in book order, whose text is written in both
 *  languages (no `PENDING` placeholder) and that gives its messages (elderPageMessages). 81 pages once the English of pages 21 to 82 is in (PR #841), 19 before it: every
 *  tutorial page and the hidden book's pages 8 to 82 with English written. The book's title page has one sentence and is out. */
export function elderBookPages(): readonly string[] {
  const written = (id: string, lang: Lang) => !bookPageSentences(lang, id).some(line => line.includes('PENDING'));
  return loadBook('en').pages
    .map(page => page.id)
    .filter(id => written(id, 'en') && written(id, 'es'))
    .filter(id => elderPageMessages(id) !== undefined);
}

/** The panel with this id (BOOK-DATA §2) on any page of the book or among the remembered panels, or undefined. Ids are unique in a validated file. */
export function panelById(book: Book, id: string): Panel | undefined {
  const canonical = PANEL_IDS[id] ?? id;
  for (const page of book.pages) {
    for (const slot of Object.values(page.panels)) {
      for (const panel of Object.values(slot ?? {})) if (panel?.id === canonical) return panel;
    }
  }
  for (const slot of Object.values(book.easy ?? {})) {
    for (const panel of Object.values(slot ?? {})) if (panel?.id === id) return panel;
  }
  return undefined;
}

/** The number of pages (page 1 is the first tutorial page). */
export function pageCount(book: Book): number {
  return book.pages.length;
}

/**
 * Map a room key to the slot key used in book pages (page 6+).
 *
 * The ring direction was inverted so that walking forward leads toward the Sanctuary
 * (HALL → GIFT → SPRING → CRATES → SEAL → BRIDGE → PIT → MEND → DIG → STEP).
 * But the book page panels were written for the old ring order
 * (HALL → STEP → DIG → MEND → PIT → BRIDGE → SEAL → CRATES → SPRING → GIFT).
 *
 * This mapping lets the player read book pages in the correct text order by walking
 * forward: the panel stored under the old slot key is shown in the new room position.
 *
 * New index → Old slot key:
 *   0: HALL → HALL
 *   1: GIFT → STEP
 *   2: SPRING → DIG
 *   3: CRATES → MEND
 *   4: SEAL → PIT
 *   5: BRIDGE → BRIDGE
 *   6: PIT → SEAL
 *   7: MEND → CRATES
 *   8: DIG → SPRING
 *   9: STEP → GIFT
 *  10: DOOR → DOOR
 */
export const BOOK_SLOT_MAP: Record<RoomKey, RoomKey> = {
  'roots-hall': 'roots-hall',
  'roots-step': 'roots-gift',
  'roots-dig': 'roots-spring',
  'roots-mend': 'roots-crates',
  'roots-pit': 'roots-seal',
  'roots-bridge': 'roots-bridge',
  'roots-seal': 'roots-pit',
  'roots-crates': 'roots-mend',
  'roots-spring': 'roots-dig',
  'roots-gift': 'roots-step',
  'roots-door': 'roots-door',
};

/**
 * The panel a slot shows on page `page` (1-based) in `layout` (EASY-LAYOUT §4), in this order:
 * 1. page `page`'s own panel, when `page` is 2 or more and the page fills the slot;
 * 2. in the easy layout, the slot's remembered panel, when it has one;
 * 3. page 1's panel.
 * The layout is optional and defaults to the teaching layout, which is today's rule. Throws on a page, room,
 * side or layout that does not exist; a validated book always has page 1's panel.
 *
 * For book pages (kind === 'book'), the room key is remapped through BOOK_SLOT_MAP so that text
 * flows in reading order when the player walks the ring forward toward the Sanctuary.
 */
export function panelAt(book: Book, page: number, room: RoomKey, side: Side, layout: BookLayout = 'teaching'): Panel {
  if (!Number.isInteger(page) || page < 1 || page > book.pages.length) {
    throw new RangeError(`page ${page} is outside 1..${book.pages.length}`);
  }
  if (!ROOM_SET.has(room)) throw new RangeError(`unknown room "${room}"`);
  if (!SIDE_SET.has(side)) throw new RangeError(`unknown side "${side}"`);
  if (!(BOOK_LAYOUTS as readonly string[]).includes(layout)) throw new RangeError(`unknown layout "${layout}"`);

  // For book pages, remap the room so text reads in order when walking forward.
  const pageObj = book.pages[page - 1];
  const slotRoom = pageObj.kind === 'book' ? BOOK_SLOT_MAP[room] : room;

  if (page >= 2) {
    const own = book.pages[page - 1].panels[slotRoom]?.[side];
    if (own) return own;
  }
  // a blank page leaves its empty slots empty: no remembered panel, no page 1 panel
  if (pageObj.blank) return { id: panelIdOf(page, room, side), layout: 'blank' };
  if (layout === 'easy') {
    const remembered = book.easy?.[room]?.[side];
    if (remembered) return remembered;
  }
  const first = book.pages[0].panels[room]?.[side];
  if (!first) throw new RangeError(`page 1 has no panel for ${room} ${side}`);
  return first;
}

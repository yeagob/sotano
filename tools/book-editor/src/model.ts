// The book editor's data rules, pure (no DOM): the two files as plain JSON, and every change the editor makes to them,
// always to both languages at once so they keep the same shape (BOOK-DATA §6: same pages, slots, layouts and facts,
// only the words differ). tests/book-editor-model.test.ts covers them.

import {
  BOOK_SLOT_MAP, LAYOUTS, ROOM_KEYS, SIDES, easyPanelIdOf, panelIdOf,
  type FileLayout, type Lang, type RoomKey, type Side,
} from '../../../src/content/book';

export const LANGS: readonly Lang[] = ['en', 'es'];
export const other = (lang: Lang): Lang => (lang === 'en' ? 'es' : 'en');

export type RawPanel = { id: string; layout: string; [field: string]: unknown };
export type RawSlot = Partial<Record<Side, RawPanel>>;
export type RawPanels = Partial<Record<RoomKey, RawSlot>>;
export interface RawPage { id: string; kind: 'tutorial' | 'book'; blank?: true; panels: RawPanels; [field: string]: unknown }
export interface RawBook { version: number; language: Lang; pages: RawPage[]; easy?: RawPanels; [field: string]: unknown }
export type Pair = Record<Lang, RawBook>;

/** Where a panel sits: a page (1-based) or the remembered panels (`easy`), a room (the file's slot key) and a side. */
export interface SlotRef { readonly page: number | 'easy'; readonly room: RoomKey; readonly side: Side }

export const FILE_LAYOUTS: readonly FileLayout[] = ['lesson', 'plate', 'prose', 'quote', 'image', 'title'];

/** The fields that carry facts: the same in both files, edited once. */
export const SHARED_FIELDS: readonly string[] = ['image', 'key', 'author', 'work', 'publisher', 'year', 'lang'];

/** The fields of each layout in the order the files write them. */
export function fieldOrder(layout: FileLayout): string[] {
  if (layout === 'quote') return ['id', 'layout', 'text', 'author', 'work', 'publisher', 'year', 'lang'];
  const spec = LAYOUTS[layout];
  return ['id', 'layout', ...spec.required.filter(f => f !== 'id'), ...spec.optional];
}

/** The fields a person writes, in each language (everything that is not the id, the layout or a fact). */
export function wordFields(layout: FileLayout): string[] {
  return fieldOrder(layout).filter(f => f !== 'id' && f !== 'layout' && !SHARED_FIELDS.includes(f));
}

export function factFields(layout: FileLayout): string[] {
  return fieldOrder(layout).filter(f => SHARED_FIELDS.includes(f));
}

export function isRequired(layout: FileLayout, field: string): boolean {
  return LAYOUTS[layout].required.includes(field);
}

export const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

/** A panel with its fields in the files' order, dropping optional fields that are empty. */
export function normalize(panel: RawPanel): RawPanel {
  const layout = panel.layout as FileLayout;
  if (!FILE_LAYOUTS.includes(layout)) return panel;
  const out: RawPanel = { id: panel.id, layout };
  for (const field of fieldOrder(layout)) {
    if (field === 'id' || field === 'layout') continue;
    const v = panel[field];
    if (v === undefined) continue;
    if (!isRequired(layout, field) && (v === '' || v === null)) continue;
    out[field] = v;
  }
  return out;
}

// ── reading ──

export function slotsOf(book: RawBook, page: number | 'easy'): RawPanels | undefined {
  if (page === 'easy') return book.easy;
  return book.pages[page - 1]?.panels;
}

export function panelOf(book: RawBook, ref: SlotRef): RawPanel | undefined {
  return slotsOf(book, ref.page)?.[ref.room]?.[ref.side];
}

/** The room whose wall shows a slot: a book page's slot key is remapped (BOOK_SLOT_MAP in src/content/book). */
export function wallRoom(book: RawBook, ref: SlotRef): RoomKey {
  if (ref.page === 'easy') return ref.room;
  return book.pages[ref.page - 1]?.kind === 'book' ? BOOK_SLOT_MAP[ref.room] : ref.room;
}

export function idFor(ref: SlotRef): string {
  return ref.page === 'easy' ? easyPanelIdOf(ref.room, ref.side) : panelIdOf(ref.page, ref.room, ref.side);
}

/** Every slot of a page in reading order: the rooms in book order, north then south. */
export function allSlots(page: number | 'easy'): SlotRef[] {
  const out: SlotRef[] = [];
  for (const room of ROOM_KEYS) for (const side of SIDES) out.push({ page, room, side });
  return out;
}

/** Every panel of both files with where it sits. */
export function* everyPanel(pair: Pair): Generator<{ lang: Lang; ref: SlotRef; panel: RawPanel }> {
  for (const lang of LANGS) {
    const book = pair[lang];
    for (let p = 1; p <= book.pages.length; p++) {
      for (const ref of allSlots(p)) { const panel = panelOf(book, ref); if (panel) yield { lang, ref, panel }; }
    }
    for (const ref of allSlots('easy')) { const panel = panelOf(book, ref); if (panel) yield { lang, ref, panel }; }
  }
}

// ── writing (always both languages) ──

/** Puts a slot object back in book order (rooms, then north before south), so a new slot lands where it belongs. */
function ordered(panels: RawPanels): RawPanels {
  const out: RawPanels = {};
  for (const room of ROOM_KEYS) {
    const slot = panels[room];
    if (!slot) continue;
    const s: RawSlot = {};
    for (const side of SIDES) if (slot[side]) s[side] = slot[side];
    if (Object.keys(s).length) out[room] = s;
  }
  return out;
}

function ensureSlots(book: RawBook, page: number | 'easy'): RawPanels {
  if (page === 'easy') return (book.easy ??= {});
  return book.pages[page - 1].panels;
}

function setSlots(book: RawBook, page: number | 'easy', panels: RawPanels) {
  if (page === 'easy') {
    if (Object.keys(panels).length === 0) delete book.easy;
    else book.easy = panels;
  } else book.pages[page - 1].panels = panels;
}

export function putPanel(book: RawBook, ref: SlotRef, panel: RawPanel | undefined) {
  const panels = clone(ensureSlots(book, ref.page));
  if (panel) {
    (panels[ref.room] ??= {})[ref.side] = normalize({ ...panel, id: idFor(ref) });
  } else if (panels[ref.room]) {
    delete panels[ref.room]![ref.side];
    if (Object.keys(panels[ref.room]!).length === 0) delete panels[ref.room];
  }
  setSlots(book, ref.page, ordered(panels));
}

/** A default image for a new panel of a layout that needs one. */
export function defaultImage(layout: FileLayout): string | undefined {
  if (layout === 'plate') return 'bestiary/doubt';
  if (layout === 'lesson' || layout === 'image') return 'lesson/blocks';
  return undefined;
}

/**
 * The same panel in a new layout: the fields the new layout has are kept (a title stays a title, a text a text),
 * the required ones it lacks start empty (the validator then names them), an image gets a default.
 */
export function relayout(panel: RawPanel | undefined, layout: FileLayout, quoteLang: Lang): RawPanel {
  const out: RawPanel = { id: panel?.id ?? '', layout };
  for (const field of fieldOrder(layout)) {
    if (field === 'id' || field === 'layout') continue;
    const v = panel?.[field];
    if (v !== undefined) out[field] = v;
    else if (field === 'image') out[field] = (typeof panel?.image === 'string' && panel.image) || defaultImage(layout);
    else if (field === 'lang') out[field] = quoteLang;
    else if (isRequired(layout, field)) out[field] = '';
  }
  return normalize(out);
}

/** Changes a slot's layout in both files (undefined empties the slot: it falls back, BOOK-DATA §6). */
export function setLayout(pair: Pair, ref: SlotRef, layout: FileLayout | undefined) {
  for (const lang of LANGS) {
    const book = pair[lang];
    putPanel(book, ref, layout === undefined ? undefined : relayout(panelOf(book, ref), layout, 'en'));
  }
}

/** Sets a field: a fact in both files, a word field in one. An empty optional field is removed. */
export function setField(pair: Pair, ref: SlotRef, field: string, value: unknown, lang?: Lang) {
  const langs = SHARED_FIELDS.includes(field) || lang === undefined ? LANGS : [lang];
  for (const l of langs) {
    const panel = panelOf(pair[l], ref);
    if (!panel) continue;
    putPanel(pair[l], ref, { ...panel, [field]: value });
  }
}

/** Swaps two slots of any pages (or puts one where the other is empty), in both files. */
export function swapSlots(pair: Pair, a: SlotRef, b: SlotRef) {
  for (const lang of LANGS) {
    const book = pair[lang];
    const pa = panelOf(book, a), pb = panelOf(book, b);
    putPanel(book, a, pb ? clone(pb) : undefined);
    putPanel(book, b, pa ? clone(pa) : undefined);
  }
}

export function copySlot(pair: Pair, ref: SlotRef): Record<Lang, RawPanel | undefined> {
  return { en: clone(panelOf(pair.en, ref)), es: clone(panelOf(pair.es, ref)) };
}

export function pasteSlot(pair: Pair, ref: SlotRef, copied: Record<Lang, RawPanel | undefined>) {
  for (const lang of LANGS) putPanel(pair[lang], ref, copied[lang] ? clone(copied[lang]) : undefined);
}

/** Every panel's id is its position (BOOK-DATA §2): set them all again after pages move. */
export function renumber(pair: Pair) {
  for (const lang of LANGS) {
    const book = pair[lang];
    book.pages.forEach((page, i) => {
      for (const room of ROOM_KEYS) for (const side of SIDES) {
        const panel = page.panels[room]?.[side];
        if (panel) panel.id = panelIdOf(i + 1, room, side);
      }
    });
    for (const room of ROOM_KEYS) for (const side of SIDES) {
      const panel = book.easy?.[room]?.[side];
      if (panel) panel.id = easyPanelIdOf(room, side);
    }
  }
}

/** A page id not used yet, from a base (`book-new`, `book-new-2`...). */
export function freshPageId(pair: Pair, base: string): string {
  const used = new Set(pair.en.pages.map(p => p.id));
  if (!used.has(base)) return base;
  for (let n = 2; ; n++) if (!used.has(`${base}-${n}`)) return `${base}-${n}`;
}

/** Inserts a page at `index` (0-based) in both files and renumbers. */
export function insertPage(pair: Pair, index: number, page: Record<Lang, RawPage>) {
  for (const lang of LANGS) pair[lang].pages.splice(index, 0, clone(page[lang]));
  renumber(pair);
}

export function addBookPage(pair: Pair, index: number, id: string, blank: boolean) {
  const page: RawPage = { id, kind: 'book', ...(blank ? { blank: true as const } : {}), panels: {} };
  insertPage(pair, index, { en: page, es: page });
}

/** The words a new panel holds until someone writes it, the same in both files (the book's own convention). */
export const PENDING_TEXT = 'PENDING — to be reviewed.';

/**
 * Inserts a tutorial page at `index` (0-based), inside the prologue: from page 3 on a tutorial page fills all 22 slots
 * (the owner's rule, tests/book.test.ts), so it starts with a pending prose panel in each; page 2 starts empty.
 * Every later page moves one on: the code's FIRST_BOOK_PAGE and the page achievements must follow (sotano-book §10).
 */
export function addTutorialPage(pair: Pair, index: number, id: string) {
  const panels: RawPanels = {};
  if (index >= 2) {
    for (const room of ROOM_KEYS) {
      const slot: RawSlot = {};
      for (const side of SIDES) slot[side] = { id: '', layout: 'prose', text: PENDING_TEXT };
      panels[room] = slot;
    }
  }
  const page: RawPage = { id, kind: 'tutorial', panels };
  insertPage(pair, index, { en: page, es: page });
}

export function duplicatePage(pair: Pair, index: number) {
  const id = freshPageId(pair, `${pair.en.pages[index].id}-copy`);
  insertPage(pair, index + 1, { en: { ...clone(pair.en.pages[index]), id }, es: { ...clone(pair.es.pages[index]), id } });
}

export function movePage(pair: Pair, index: number, to: number) {
  for (const lang of LANGS) {
    const [page] = pair[lang].pages.splice(index, 1);
    pair[lang].pages.splice(to, 0, page);
  }
  renumber(pair);
}

export function deletePage(pair: Pair, index: number) {
  for (const lang of LANGS) pair[lang].pages.splice(index, 1);
  renumber(pair);
}

/** Sets a page's id, kind or blank flag in both files. */
export function setPageProp(pair: Pair, index: number, prop: 'id' | 'kind' | 'blank', value: string | boolean) {
  for (const lang of LANGS) {
    const page = pair[lang].pages[index];
    if (prop === 'blank') {
      const { blank: _blank, ...rest } = page;
      void _blank;
      const next: RawPage = value ? { id: rest.id, kind: rest.kind, blank: true, panels: rest.panels } : { ...rest };
      pair[lang].pages[index] = next;
    } else if (prop === 'kind') {
      page.kind = value as RawPage['kind'];
      if (value === 'tutorial') delete page.blank;
    } else page.id = String(value);
  }
}

/** The tutorial pages count (pages 1 to N): the first book page is N + 1 (FIRST_BOOK_PAGE in src/game/roots-book.ts). */
export function tutorialCount(book: RawBook): number {
  let n = 0;
  while (n < book.pages.length && book.pages[n].kind === 'tutorial') n++;
  return n;
}

// ── search and problems ──

/** Whether any word of a panel (in either file) contains the query, or its id does. */
export function panelMatches(pair: Pair, ref: SlotRef, query: string): boolean {
  const q = query.toLocaleLowerCase();
  for (const lang of LANGS) {
    const panel = panelOf(pair[lang], ref);
    if (!panel) continue;
    for (const v of Object.values(panel)) if (typeof v === 'string' && v.toLocaleLowerCase().includes(q)) return true;
  }
  return false;
}

/** Where a validator problem points: a page (or the remembered panels), a room and a side when it names them. */
export function problemTarget(problem: string): { page?: number | 'easy'; room?: RoomKey; side?: Side } {
  const out: { page?: number | 'easy'; room?: RoomKey; side?: Side } = {};
  const page = /\bpage (\d+)\b/.exec(problem);
  if (page) out.page = Number(page[1]);
  else if (/(^|\s)easy\b/.test(problem)) out.page = 'easy';
  const room = /\b(roots-[a-z]+)\b/.exec(problem);
  if (room && (ROOM_KEYS as readonly string[]).includes(room[1])) out.room = room[1] as RoomKey;
  const side = /\b(north|south)\b/.exec(problem);
  if (side) out.side = side[1] as Side;
  return out;
}

/** The words of a slot that differ between languages only in being the same text: likely not translated yet. */
export function untranslated(pair: Pair, ref: SlotRef, to: Lang): string[] {
  const from = other(to);
  const a = panelOf(pair[from], ref), b = panelOf(pair[to], ref);
  if (!a || !b || !FILE_LAYOUTS.includes(a.layout as FileLayout)) return [];
  return wordFields(a.layout as FileLayout).filter(f => typeof a[f] === 'string' && a[f] !== '' && (b[f] === undefined || b[f] === '' || b[f] === a[f]));
}

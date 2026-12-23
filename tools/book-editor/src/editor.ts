import { ACHIEVEMENT_GUIDE_START, POTION_GUIDE_START, PRACTICE_GUIDE_PAGES, PRACTICE_GUIDE_START, TOTAL_GUIDE_PAGES } from '../../../src/content/book/practice-guide';
import { POTION_GUIDE_PAGES, potionGuideRecipes } from '../../../src/content/book/potion-guide';
import { ITEM_BY_ID } from '../../../src/content/items';
import { EN } from '../../../src/i18n/locales/en';
import { ES } from '../../../src/i18n/locales/es';
// The Roots book editor (tools/book-editor/README.md): every page of the book in both languages, every panel carved by
// the game's own renderer (src/render/tablets.ts) and checked by the game's own validator (src/content/book), edited
// in both files at once and saved in the files' own layout (format.ts). Translation goes through the local server,
// which holds the Gemini key (server.mjs).

import {
  BOOK_SLOT_MAP, BUDGET, BookValidationError, bookProgressRanges, KEY_ACTIONS, PLACEHOLDER_ACTIONS, ROOM_KEYS, bookRefs, measuredLength, panelAt,
  quoteSource, readingBook, validateBook, type Book, type FileLayout, type Lang, type Panel, type RoomKey, type Side,
} from '../../../src/content/book';
import { rootsLayout } from '../../../src/game/roots-book';
import { GUIDE_FIRST, GUIDE_PAGES, guideText } from '../../../src/content/book/achievement-guide';
import { BESTIARY_PORTRAITS, LESSON_IMAGES, knownImageIds, resolveImage } from '../../../src/content/book/images';
import type { Device } from '../../../src/input/bindings';
import { PANEL_H, PANEL_W, panelImageIds } from '../../../src/render/panel-layout';
import { carvePanel, panelImages, type PanelReport } from '../../../src/render/tablets';
import { formatBook } from './format';
import {
  FILE_LAYOUTS, LANGS, addBookPage, addTutorialPage, allSlots, clone, copySlot, deletePage, duplicatePage, factFields, freshPageId,
  idFor, isRequired, movePage, other, panelMatches, panelOf, pasteSlot, problemTarget, renumber, setField, setLayout,
  setPageProp, swapSlots, tutorialCount, untranslated, wallRoom, wordFields,
  type Pair, type RawBook, type RawPanel, type SlotRef,
} from './model';

// ── state ──

type ViewLang = Lang | 'both';
type PageSel = number | 'easy';

interface FileMeta { text: string; eol: '\n' | '\r\n'; mtime: number }

const S = {
  pair: undefined as unknown as Pair,
  disk: undefined as unknown as Record<Lang, FileMeta>,
  saved: '' as string,
  page: 1 as PageSel,
  sel: undefined as SlotRef | undefined,
  view: 'both' as ViewLang,
  device: 'keyboard' as Device,
  zoom: 140,
  search: '',
  problems: [] as string[],
  undo: [] as string[],
  redo: [] as string[],
  lastEditKey: '',
  lastEditAt: 0,
  clipboard: undefined as Record<Lang, RawPanel | undefined> | undefined,
  saving: false,
};

const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector(sel) as T;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, unknown> = {}, ...kids: (Node | string | undefined | false)[]) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false) continue;
    if (k === 'class') e.className = String(v);
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v as EventListener);
    else if (k in e && typeof v !== 'string') (e as unknown as Record<string, unknown>)[k] = v;
    else e.setAttribute(k, String(v));
  }
  for (const kid of kids) if (kid !== undefined && kid !== false) e.append(kid);
  return e;
};

const ROOM_NAME: Record<RoomKey, string> = {
  'roots-hall': 'Hall', 'roots-step': 'Step', 'roots-dig': 'Dig', 'roots-mend': 'Mend', 'roots-pit': 'Pit',
  'roots-bridge': 'Bridge', 'roots-seal': 'Seal', 'roots-crates': 'Crates', 'roots-spring': 'Spring', 'roots-gift': 'Gift',
  'roots-door': 'Door (way down)',
};
const FIELD_NAME: Record<string, string> = {
  title: 'Title', subtitle: 'Subtitle', text: 'Text', note: 'Note', caption: 'Caption',
  image: 'Image', key: 'Key cap', author: 'Author', work: 'Work', publisher: 'Publisher', year: 'Year', lang: 'Original language',
};
const LAYOUT_NAME: Record<FileLayout, string> = {
  lesson: 'Lesson — image, title, text, key cap', plate: 'Plate — portrait, title, subtitle, text, note',
  prose: 'Prose — the book’s own voice', quote: 'Quote — someone else’s words (book pages)',
  image: 'Image — a picture and a caption', title: 'Title — one large line',
};

const snapshot = () => JSON.stringify(S.pair);
const book = (lang: Lang) => S.pair[lang];
const pageCount = () => S.pair.en.pages.length;
// Negative selections identify generated spreads; authored selections keep their file numbers,
// so editing, history, Publish and old saved editor positions never renumber the book.
const generated = (page: PageSel) => typeof page === 'number' && page < 0;
const achievementSelection = (page: number) => -page <= GUIDE_PAGES;
const potionSelection = (page: number) => -page > GUIDE_PAGES + PRACTICE_GUIDE_PAGES;
const guideGroups = [
  { title: 'Practice catalogue · Prácticas', selections: Array.from({ length: PRACTICE_GUIDE_PAGES }, (_, i) => -GUIDE_PAGES - i - 1) },
  { title: 'Potion catalogue · Pociones', selections: Array.from({ length: POTION_GUIDE_PAGES }, (_, i) => -GUIDE_PAGES - PRACTICE_GUIDE_PAGES - i - 1) },
  { title: 'Achievement guide · Logros', selections: Array.from({ length: GUIDE_PAGES }, (_, i) => -i - 1) },
];
const readingNumber = (page: number) => {
  if (!generated(page)) return page >= GUIDE_FIRST ? page + TOTAL_GUIDE_PAGES : page;
  // Preserve the saved editor selection IDs even though their reading positions moved.
  if (potionSelection(page)) return POTION_GUIDE_START - page - GUIDE_PAGES - PRACTICE_GUIDE_PAGES - 1;
  return achievementSelection(page) ? ACHIEVEMENT_GUIDE_START - page - 1 : PRACTICE_GUIDE_START - page - GUIDE_PAGES - 1;
};
function navigationPages(): PageSel[] {
  return [
    ...S.pair.en.pages.slice(0, GUIDE_FIRST - 1).map((_, i) => i + 1),
    ...guideGroups.flatMap(group => group.selections),
    ...S.pair.en.pages.slice(GUIDE_FIRST - 1).map((_, i) => i + GUIDE_FIRST),
    'easy',
  ];
}
const generatedLabel = (page: number) => achievementSelection(page)
  ? `Achievements ${-page} / ${GUIDE_PAGES}`
  : potionSelection(page) ? `Potions ${-page - GUIDE_PAGES - PRACTICE_GUIDE_PAGES} / ${POTION_GUIDE_PAGES}`
  : `Practices ${-page - GUIDE_PAGES} / ${PRACTICE_GUIDE_PAGES}`;
const practicePrefix = 'practice-guide-';
function generatedWords(panel: Extract<Panel, { layout: 'image' | 'plate' }>, lang: Lang): { name: string; description: string } {
  if (panel.layout === 'plate') {
    const rows = panel.potion ? potionGuideRecipes(lang, panel.potion) : [];
    return { name: panel.title, description: [panel.subtitle, panel.text, ...rows.map(row => `${row.label}: ${row.text}`)].join(' ') };
  }
  if (!panel.id.startsWith(practicePrefix)) return guideText(panel.id.slice(6), lang);
  const id = panel.id.slice(practicePrefix.length);
  const def = ITEM_BY_ID.get(id);
  const catalog = lang === 'es' ? ES : EN;
  const text = (catalog.content.items as Record<string, { name?: string; description?: string; effect?: string }>)[id];
  const messages = catalog.messages as Record<string, string>;
  return { name: text?.name ?? def?.name ?? id, description: [text?.description ?? def?.description,
    messages[`teach.${id}.quote`], messages[`teach.${id}.lesson`], text?.effect ?? def?.effect].filter(Boolean).join(' ') };
}
const generatedPanel = (lang: Lang, ref: SlotRef): Panel => {
  const b = readingBook(book(lang) as unknown as Book);
  return panelAt(b, readingNumber(ref.page as number), BOOK_SLOT_MAP[ref.room], ref.side, 'easy');
};
const cardId = (ref: SlotRef) => generated(ref.page) ? generatedPanel('en', ref).id : idFor(ref);
function generatedMatches(ref: SlotRef, text: string) {
  const p = generatedPanel('en', ref);
  if (p.layout === 'plate') return [p.id, ...LANGS.flatMap(l => {
    const selected = generatedPanel(l, ref);
    return selected.layout === 'plate' ? Object.values(generatedWords(selected, l)) : [];
  })].some(t => t.toLocaleLowerCase().includes(text.toLocaleLowerCase()));
  if (p.layout !== 'image') return false;
  return [p.id, ...LANGS.flatMap(l => Object.values(generatedWords(p, l)))].some(t => t.toLocaleLowerCase().includes(text.toLocaleLowerCase()));
}
const isDirty = () => formatted().en !== S.disk.en.text || formatted().es !== S.disk.es.text;

let formatCache: { snap: string; out: Record<Lang, string> } | undefined;
function formatted(): Record<Lang, string> {
  const snap = snapshot();
  if (formatCache?.snap !== snap) formatCache = { snap, out: { en: formatBook(S.pair.en, S.disk.en.eol), es: formatBook(S.pair.es, S.disk.es.eol) } };
  return formatCache.out;
}

// ── changes and history ──

/** Every change goes through here: it records the undo step (typing in one field joins one step), applies, redraws. */
function change(fn: (pair: Pair) => void, editKey = '') {
  const now = Date.now();
  const joins = editKey !== '' && editKey === S.lastEditKey && now - S.lastEditAt < 1500;
  if (!joins) { S.undo.push(snapshot()); if (S.undo.length > 200) S.undo.shift(); S.redo = []; }
  S.lastEditKey = editKey; S.lastEditAt = now;
  fn(S.pair);
  afterChange(editKey === '');
}

function afterChange(structural: boolean) {
  scheduleValidate();
  if (structural) renderAll();
  else { renderGrid(); renderPreviews(); renderCounters(); renderTop(); }
}

function undo() {
  const prev = S.undo.pop();
  if (!prev) return;
  S.redo.push(snapshot());
  S.pair = JSON.parse(prev) as Pair;
  S.lastEditKey = '';
  afterChange(true);
}
function redo() {
  const next = S.redo.pop();
  if (!next) return;
  S.undo.push(snapshot());
  S.pair = JSON.parse(next) as Pair;
  S.lastEditKey = '';
  afterChange(true);
}

// ── validation ──

let validateTimer = 0;
function scheduleValidate() {
  clearTimeout(validateTimer);
  validateTimer = window.setTimeout(validate, 200);
}
function validate() {
  try { validateBook(S.pair.en, S.pair.es, bookRefs()); S.problems = []; }
  catch (e) { S.problems = e instanceof BookValidationError ? [...e.problems] : [String(e)]; }
  renderTop(); renderPageList(); renderGrid(); renderSlotProblems();
}

function problemsOf(ref: SlotRef): string[] {
  return S.problems.filter(p => {
    const t = problemTarget(p);
    return t.page === ref.page && t.room === ref.room && t.side === ref.side;
  });
}
function pageHasProblem(page: PageSel): boolean {
  return S.problems.some(p => problemTarget(p).page === page);
}

// ── carving ──

const LAYOUT_OF_PAGE = (page: PageSel) => (page === 1 ? 'teaching' : 'easy');

/** What a slot shows in the game: its own panel, or what it falls back to, and from where. */
function shownPanel(lang: Lang, ref: SlotRef): { panel: Panel; own: boolean; from?: string } {
  if (generated(ref.page)) { const panel = generatedPanel(lang, ref); return { panel, own: panel.layout !== 'blank', from: 'blank slab' }; }
  const b = book(lang);
  const own = panelOf(b, ref);
  if (own) return { panel: own as unknown as Panel, own: true };
  if (ref.page === 'easy') {
    const first = panelOf(b, { page: 1, room: ref.room, side: ref.side });
    return { panel: (first ?? { id: idFor(ref), layout: 'blank' }) as unknown as Panel, own: false, from: 'page 1' };
  }
  try {
    const panel = panelAt(b as unknown as Book, ref.page, wallRoom(b, ref), ref.side, LAYOUT_OF_PAGE(ref.page));
    const from = panel.layout === 'blank' ? 'blank slab' : panel.id.startsWith('easy-') ? 'remembered' : 'page 1';
    return { panel, own: false, from };
  } catch {
    return { panel: { id: idFor(ref), layout: 'blank' }, own: false, from: 'nothing' };
  }
}

function carve(canvas: HTMLCanvasElement, panel: Panel, page: PageSel, lang: Lang, device: Device): PanelReport {
  canvas.width = PANEL_W; canvas.height = PANEL_H;
  const g = canvas.getContext('2d')!;
  g.clearRect(0, 0, PANEL_W, PANEL_H);
  try {
    return carvePanel(g, panel, page === 'easy' ? 1 : generated(page) ? readingNumber(page) : page, { lang, device });
  } catch (e) {
    g.fillStyle = '#300'; g.fillRect(0, 0, PANEL_W, PANEL_H);
    g.fillStyle = '#f88'; g.font = '28px sans-serif'; g.fillText(`Cannot carve: ${String(e).slice(0, 60)}`, 30, 260);
    return { id: panel.id, overflow: ['error'], missing: [] };
  }
}

/** Carves only when what the canvas shows changed. Waits for images the panel needs, then carves again. */
const requestedImages = new Set<string>();
function carveCached(canvas: HTMLCanvasElement, panel: Panel, page: PageSel, lang: Lang, device: Device): PanelReport {
  const key = JSON.stringify([panel, page, lang, device]);
  const cached = (canvas as unknown as { _key?: string; _report?: PanelReport });
  if (cached._key === key && cached._report) return cached._report;
  const report = carve(canvas, panel, page, lang, device);
  cached._key = key; cached._report = report;
  // an image is asked for once: a pending image (no file) stays missing and is drawn as the placeholder
  const ids = report.missing.filter(id => panelImages.state(id) === 'loading' && !requestedImages.has(id));
  if (ids.length) {
    ids.forEach(id => requestedImages.add(id));
    void panelImages.preload(ids).then(() => {
      if (generated(page)) ids.forEach(id => requestedImages.delete(id));
      invalidateCarvings(); renderGrid();
      if (generated(S.page)) renderInspector(); else renderPreviews();
    });
  }
  return report;
}
function invalidateCarvings() {
  document.querySelectorAll('canvas').forEach(c => { delete (c as unknown as { _key?: string })._key; });
}

const devicesFor = (p: Panel): boolean =>
  (p.layout === 'lesson' && p.key !== undefined) || ((p.layout === 'lesson' || p.layout === 'plate') && p.text.includes('{'));

// ── top bar ──

function renderTop() {
  const jump = $<HTMLSelectElement>('#jump');
  const want = String(S.page);
  if (jump.options.length !== pageCount() + TOTAL_GUIDE_PAGES + 1 || jump.dataset.sig !== S.pair.en.pages.map(p => p.id).join('|')) {
    jump.replaceChildren(
      ...navigationPages().map(page => el('option', { value: String(page) }, page === 'easy'
        ? 'Remembered panels (easy)' : generated(page) ? generatedLabel(page)
        : `${page} · ${S.pair.en.pages[page - 1].id}`)),
    );
    jump.dataset.sig = S.pair.en.pages.map(p => p.id).join('|');
  }
  jump.value = want;
  $<HTMLButtonElement>('#prev').disabled = S.page === 1;
  $<HTMLButtonElement>('#next').disabled = S.page === 'easy';
  document.querySelectorAll<HTMLButtonElement>('#view-lang button').forEach(b => b.classList.toggle('on', b.dataset.v === S.view));
  $<HTMLButtonElement>('#undo').disabled = S.undo.length === 0;
  $<HTMLButtonElement>('#redo').disabled = S.redo.length === 0;
  const pb = $<HTMLButtonElement>('#problems-btn');
  pb.textContent = S.problems.length ? `⚠ ${S.problems.length} problem${S.problems.length === 1 ? '' : 's'}` : '✓ valid';
  pb.className = `pill ${S.problems.length ? 'bad' : 'ok'}`;
  const dirty = isDirty();
  $<HTMLButtonElement>('#save').classList.toggle('dirty', dirty);
  document.title = `${dirty ? '● ' : ''}The Roots — Book editor`;
}

// ── page list ──

function renderPageList() {
  const list = $('#page-list');
  const q = S.search.trim();
  const tutorials = tutorialCount(S.pair.en);
  const items: HTMLElement[] = [el('li', { class: 'sep' }, `Prologue · tutorial (1–${tutorials})`)];
  const pageItem = (page: PageSel, label: string, meta: string) => {
    let hit = false;
    if (q) {
      const ql = q.toLocaleLowerCase();
      hit = label.toLocaleLowerCase().includes(ql) || String(page) === q || allSlots(page).some(r => generated(page) ? generatedMatches(r, q) : panelMatches(S.pair, r, q));
    }
    const li = el('li', {
      class: [S.page === page ? 'on' : '', pageHasProblem(page) ? 'bad' : '', hit ? 'hit' : ''].join(' '),
      onclick: () => goto(page),
      title: label,
    }, el('span', { class: 'n' }, page === 'easy' ? '↺' : generated(page) ? `★${readingNumber(page) - GUIDE_FIRST + 1}` : String(page)), el('span', { class: 'pid' }, label), el('span', { class: 'meta' }, meta));
    if (q && !hit) li.style.opacity = '.35';
    return li;
  };
  S.pair.en.pages.forEach((p, i) => {
    if (i === GUIDE_FIRST - 1) {
      for (const group of guideGroups) {
        items.push(el('li', { class: 'sep' }, group.title));
        for (const selection of group.selections) {
          const own = allSlots(selection).filter(r => generatedPanel('en', r).layout !== 'blank').length;
          items.push(pageItem(selection, generatedLabel(selection), String(own)));
        }
      }
    }
    if (i === tutorials) items.push(el('li', { class: 'sep' }, `The book (${tutorials + 1}–${pageCount()})`));
    const own = allSlots(i + 1).filter(r => panelOf(S.pair.en, r)).length;
    items.push(pageItem(i + 1, p.id, `${own}${p.blank ? ' · blank' : ''}`));
  });
  items.push(el('li', { class: 'sep' }, 'Easy layout'));
  items.push(pageItem('easy', 'Remembered panels', String(allSlots('easy').filter(r => panelOf(S.pair.en, r)).length)));
  list.replaceChildren(...items);
  list.querySelector('li.on')?.scrollIntoView({ block: 'nearest' });
  const index = typeof S.page === 'number' ? S.page - 1 : -1;
  $<HTMLButtonElement>('#page-add').disabled = generated(S.page);
  $<HTMLButtonElement>('#page-up').disabled = index <= 0;
  $<HTMLButtonElement>('#page-down').disabled = index < 0 || index >= pageCount() - 1;
  $<HTMLButtonElement>('#page-del').disabled = index <= 0;
  $<HTMLButtonElement>('#page-dup').disabled = index < 0;
}

// ── the page ──

function renderPageHead() {
  const head = $('#page-head');
  if (S.page === 'easy') {
    head.replaceChildren(
      el('h1', {}, 'Remembered panels'),
      el('div', { class: 'hint' }, 'Shown in the easy layout (pages 2 and on) where a page leaves the slot out and page 1’s lesson names an exercise the easy room no longer holds. No quotes here.'),
    );
    return;
  }
  if (generated(S.page)) {
    head.replaceChildren(
      el('h1', {}, generatedLabel(S.page)),
      el('button', { onclick: () => openGallery() }, 'Gallery ↗'),
      el('div', { class: 'hint' }, achievementSelection(S.page) ? 'Generated from the achievement catalogue. Click a wall panel to read how to unlock it.' : potionSelection(S.page) ? 'Generated from the two recipe books. Click a wall panel to see both ways to brew it.' : 'Generated from the active practice catalogue. Edit the canonical text in Practices, not on this wall.'),
    );
    return;
  }
  const index = S.page - 1;
  const page = S.pair.en.pages[index];
  const idInput = el('input', { type: 'text', value: page.id, size: 22, title: 'The page id (a-z, 0-9 and -), the same in both files' }) as HTMLInputElement;
  idInput.addEventListener('change', () => {
    const v = idInput.value.trim();
    if (!/^[a-z0-9-]+$/.test(v)) { toast('A page id is lower-case letters, digits and dashes.', true); idInput.value = page.id; return; }
    if (S.pair.en.pages.some((p, i) => i !== index && p.id === v)) { toast('Another page has that id.', true); idInput.value = page.id; return; }
    change(pair => setPageProp(pair, index, 'id', v));
  });
  const kind = el('select', { title: 'Tutorial pages come before every book page' },
    el('option', { value: 'tutorial' }, 'Tutorial page'), el('option', { value: 'book' }, 'Book page')) as HTMLSelectElement;
  kind.value = page.kind;
  kind.addEventListener('change', () => {
    if (!confirm('Changing a page between tutorial and book moves where the book begins: the first book page, the page stone and the page achievements (sotano-book §10). Change it?')) { kind.value = page.kind; return; }
    change(pair => setPageProp(pair, index, 'kind', kind.value));
  });
  const blank = el('input', { type: 'checkbox', checked: Boolean(page.blank), disabled: page.kind !== 'book' }) as HTMLInputElement;
  blank.addEventListener('change', () => change(pair => setPageProp(pair, index, 'blank', blank.checked)));
  const fallback = page.kind === 'book' && page.blank ? 'Slots left out show an empty slab.'
    : S.page === 1 ? 'Page 1 must fill all 22 slots.'
    : page.kind === 'tutorial' && S.page >= 3 ? 'Tutorial pages 3 and on fill all 22 slots (owner’s rule).'
    : 'Slots left out show the remembered panel, else page 1’s (shown faded).';
  head.replaceChildren(
    el('h1', {}, `Page ${S.page}`),
    el('label', { class: 'inline' }, 'Id', idInput),
    el('label', { class: 'inline' }, kind),
    el('label', { class: 'inline', title: 'A blank book page shows empty slabs where it leaves a slot out' }, blank, 'Blank'),
    el('button', { onclick: () => openGallery(), title: 'The game’s own panel gallery for this page (shows the saved book)' }, 'Gallery ↗'),
    el('button', { onclick: () => translatePageDialog() }, 'Translate page…'),
    el('div', { class: 'hint' }, `${S.page === 1 ? 'Seen in the teaching layout.' : 'Seen only in the easy rooms.'} ${fallback} Drag a panel onto another slot to swap them.`),
  );
}

interface CellEls { root: HTMLElement; figs: Record<Lang, { fig: HTMLElement; canvas: HTMLCanvasElement; tag: HTMLElement }>; cap: HTMLElement; from: HTMLElement }
let cells = new Map<string, CellEls>();
let gridSig = '';
const refKey = (r: SlotRef) => `${r.page}|${r.room}|${r.side}`;

function buildGrid() {
  const grid = $('#grid');
  const langs = S.view === 'both' ? LANGS : [S.view];
  grid.style.gridTemplateColumns = `100px repeat(2, minmax(${S.zoom * langs.length + 14}px, 1fr))`;
  const kids: HTMLElement[] = [el('div'), el('div', { class: 'colhead' }, 'North wall'), el('div', { class: 'colhead' }, 'South wall')];
  cells = new Map();
  const literary = typeof S.page === 'number' && S.pair.en.pages[S.page - 1]?.kind === 'book';
  const rooms = literary ? [...rootsLayout().ring, rootsLayout().door].map(wall => BOOK_SLOT_MAP[wall as RoomKey]) : ROOM_KEYS;
  for (const room of rooms) {
    const wall = generated(S.page) ? BOOK_SLOT_MAP[room] : S.page !== 'easy' ? wallRoom(S.pair.en, { page: S.page, room, side: 'north' }) : room;
    kids.push(el('div', { class: 'room' }, el('b', {}, ROOM_NAME[literary ? wall : room]),
      literary ? undefined : wall !== room ? `on the wall of ${ROOM_NAME[wall]}` : room));
    for (const side of ['north', 'south'] as Side[]) {
      const ref: SlotRef = { page: S.page, room, side };
      const figs = {} as CellEls['figs'];
      const thumbs = el('div', { class: 'thumbs' });
      for (const lang of langs) {
        const canvas = el('canvas', { width: PANEL_W, height: PANEL_H }) as HTMLCanvasElement;
        const tag = el('span', { class: 'tag lang' }, lang.toUpperCase());
        const fig = el('figure', {}, canvas);
        thumbs.append(fig);
        figs[lang] = { fig, canvas, tag };
      }
      const from = el('span', { class: 'tag from' });
      const cap = el('div', { class: 'cap' });
      const root = el('div', {
        class: 'cell', draggable: !generated(S.page),
        onclick: () => select(ref),
        ondblclick: () => { select(ref); (document.querySelector('#inspector textarea') as HTMLTextAreaElement | null)?.focus(); },
      }, from, thumbs, cap);
      root.addEventListener('dragstart', e => { e.dataTransfer!.setData('text/x-slot', JSON.stringify(ref)); e.dataTransfer!.effectAllowed = 'move'; });
      root.addEventListener('dragover', e => { if (e.dataTransfer!.types.includes('text/x-slot')) { e.preventDefault(); root.classList.add('drop'); } });
      root.addEventListener('dragleave', () => root.classList.remove('drop'));
      root.addEventListener('drop', e => {
        root.classList.remove('drop');
        const raw = e.dataTransfer!.getData('text/x-slot');
        if (!raw) return;
        e.preventDefault();
        const src = JSON.parse(raw) as SlotRef;
        if (generated(src.page) || generated(ref.page) || refKey(src) === refKey(ref)) return;
        change(pair => swapSlots(pair, src, ref));
        select(ref);
        toast(`Swapped ${idFor(src)} and ${idFor(ref)}.`);
      });
      cells.set(refKey(ref), { root, figs, cap, from });
      kids.push(root);
    }
  }
  grid.replaceChildren(...kids);
}

function renderGrid() {
  const sig = `${S.page}|${S.view}|${S.zoom}`;
  if (sig !== gridSig) { buildGrid(); gridSig = sig; }
  const q = S.search.trim();
  for (const ref of allSlots(S.page)) {
    const c = cells.get(refKey(ref));
    if (!c) continue;
    c.root.classList.toggle('on', S.sel !== undefined && refKey(S.sel) === refKey(ref));
    c.root.classList.toggle('hit', q !== '' && (generated(ref.page) ? generatedMatches(ref, q) : panelMatches(S.pair, ref, q)));
    let own = true, from = '', layout = '';
    const errs: string[] = [];
    for (const lang of Object.keys(c.figs) as Lang[]) {
      const shown = shownPanel(lang, ref);
      own = shown.own; from = shown.from ?? ''; layout = shown.panel.layout;
      const report = carveCached(c.figs[lang].canvas, shown.panel, S.page, lang, S.device);
      c.figs[lang].canvas.className = report.overflow.length ? 'over' : report.missing.length ? 'missing' : '';
      if (report.overflow.length && shown.own) errs.push(`${lang}: overflow ${report.overflow.join(', ')}`);
    }
    c.root.classList.toggle('inherited', !own);
    c.from.textContent = own ? layout : `empty → ${from}`;
    const nProblems = problemsOf(ref).length;
    c.cap.replaceChildren(
      el('span', {}, own ? cardId(ref) : `${cardId(ref)} (empty)`),
      errs.length || nProblems ? el('span', { class: 'err' }, [errs.length ? 'overflow' : '', nProblems ? `${nProblems} problem${nProblems > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ')) : el('span'),
    );
  }
}

// ── the inspector ──

let counters: (() => void)[] = [];
let previewCanvases: { lang: Lang; canvas: HTMLCanvasElement; cap: HTMLElement }[] = [];

function renderInspector() {
  const box = $('#inspector');
  counters = []; previewCanvases = [];
  const ref = S.sel;
  if (!ref || ref.page !== S.page) {
    box.replaceChildren(el('div', { class: 'empty' }, 'Click a panel to edit it. Double-click to start typing. Alt+← / Alt+→ turn the page.'));
    return;
  }
  if (generated(ref.page)) {
    const p = generatedPanel('en', ref);
    box.replaceChildren(el('h2', {}, p.layout === 'image' || p.layout === 'plate' ? p.id : 'Empty slab'));
    if (p.layout !== 'image' && p.layout !== 'plate') return;
    for (const lang of LANGS) {
      const translated = generatedPanel(lang, ref);
      const t = generatedWords(translated.layout === 'plate' ? translated : p, lang);
      const canvas = el('canvas');
      const cap = el('div', { class: 'sub' }, lang.toUpperCase());
      box.append(el('h3', {}, t.name), el('p', {}, t.description), cap, canvas);
      previewCanvases.push({ lang, canvas, cap });
      carveCached(canvas, generatedPanel(lang, ref), ref.page, lang, S.device);
    }
    return;
  }
  const en = panelOf(S.pair.en, ref);
  const wall = wallRoom(S.pair.en, ref);
  const kids: (HTMLElement | undefined)[] = [];
  kids.push(el('h2', {}, idFor(ref)));
  kids.push(el('div', { class: 'sub' }, `${ref.page === 'easy' ? 'Remembered panel' : `Page ${ref.page}`} · ${ROOM_NAME[ref.room]} · ${ref.side} wall${wall !== ref.room ? ` · shown on the wall of ${ROOM_NAME[wall]}` : ''}`));

  // layout
  const pageKind = ref.page === 'easy' ? 'easy' : S.pair.en.pages[ref.page - 1].kind;
  const layoutSel = el('select', {},
    el('option', { value: '' }, ref.page === 1 ? '(empty — not allowed on page 1)' : '(empty — falls back)'),
    ...FILE_LAYOUTS.map(l => el('option', { value: l, disabled: l === 'quote' && pageKind !== 'book' }, LAYOUT_NAME[l])),
  ) as HTMLSelectElement;
  layoutSel.value = en?.layout ?? '';
  layoutSel.addEventListener('change', () => {
    const v = layoutSel.value as FileLayout | '';
    if (!v && en && !confirm(`Empty slot ${idFor(ref)} in both languages? (Undo brings it back.)`)) { layoutSel.value = en.layout; return; }
    change(pair => setLayout(pair, ref, v || undefined));
  });
  kids.push(el('div', { class: 'row' }, el('label', {}, 'Layout'), layoutSel));

  if (!en) {
    const shown = shownPanel('en', ref);
    kids.push(el('div', { class: 'empty' }, `This slot is empty: the game shows ${shown.from === 'blank slab' ? 'an empty slab' : `${shown.from}’s panel (${shown.panel.id})`}. Choose a layout to write a panel here.`));
    if (shown.panel.layout !== 'blank' && ref.page !== 1) {
      kids.push(el('div', { class: 'actions' }, el('button', {
        onclick: () => change(pair => pasteSlot(pair, ref, {
          en: clone(shownPanel('en', ref).panel as unknown as RawPanel),
          es: clone(shownPanel('es', ref).panel as unknown as RawPanel),
        })),
      }, 'Start from the panel shown')));
    }
    kids.push(clipboardActions(ref, false));
    kids.push(previews(ref));
    box.replaceChildren(...kids.filter(Boolean) as HTMLElement[]);
    renderPreviews();
    return;
  }

  const layout = en.layout as FileLayout;
  // the facts, shared by both files
  for (const field of factFields(layout)) kids.push(factInput(ref, layout, field));
  // the words, one column per language
  for (const field of wordFields(layout)) kids.push(wordPair(ref, layout, field));
  if (layout === 'quote') {
    const src = el('div', { class: 'sub' });
    counters.push(() => {
      const p = panelOf(S.pair.en, ref);
      if (!p) return;
      const line = quoteSource({ work: String(p.work ?? ''), publisher: typeof p.publisher === 'string' ? p.publisher : undefined, year: typeof p.year === 'number' ? p.year : undefined });
      src.textContent = `Source line: “${line}” · ${[...line].length}/60`;
      src.style.color = [...line].length > 60 ? 'var(--red)' : '';
    });
    kids.push(src);
    kids.push(el('div', { class: 'sub' }, 'The original goes in its language’s file, our translation in the other. Record the source in docs/lore/SOURCES.md.'));
  }

  kids.push(el('div', { class: 'actions' },
    el('button', { onclick: () => translateSlots([ref], 'en', 'es', 'all') }, 'Translate panel EN → ES'),
    el('button', { onclick: () => translateSlots([ref], 'es', 'en', 'all') }, 'ES → EN'),
  ));
  kids.push(clipboardActions(ref, true));
  kids.push(el('div', { id: 'slot-problems' }));
  kids.push(previews(ref));
  box.replaceChildren(...kids.filter(Boolean) as HTMLElement[]);
  renderCounters(); renderPreviews(); renderSlotProblems();
}

function clipboardActions(ref: SlotRef, has: boolean): HTMLElement {
  return el('div', { class: 'actions' },
    has ? el('button', { onclick: () => { S.clipboard = copySlot(S.pair, ref); toast(`Copied ${idFor(ref)}.`); renderInspector(); } }, 'Copy panel') : undefined,
    S.clipboard ? el('button', { onclick: () => change(pair => pasteSlot(pair, ref, S.clipboard!)) }, 'Paste panel here') : undefined,
    has ? el('button', { class: 'danger', onclick: () => change(pair => setLayout(pair, ref, undefined)) }, 'Empty slot') : undefined,
  );
}

function factInput(ref: SlotRef, layout: FileLayout, field: string): HTMLElement {
  const p = panelOf(S.pair.en, ref)!;
  const value = p[field];
  const label = el('label', {}, FIELD_NAME[field] ?? field);
  if (field === 'image') {
    const thumb = imageThumb(String(value ?? ''));
    const input = el('input', { type: 'text', value: String(value ?? ''), size: 26, list: 'image-ids' }) as HTMLInputElement;
    input.addEventListener('change', () => change(pair => setField(pair, ref, 'image', input.value.trim())));
    return el('div', { class: 'row' }, label, el('div', { class: 'imgpick' }, thumb, input,
      el('button', { onclick: () => imagePicker(String(value ?? ''), id => change(pair => setField(pair, ref, 'image', id))) }, 'Choose…')));
  }
  if (field === 'key') {
    const sel = el('select', {}, el('option', { value: '' }, '(no key cap)'), ...KEY_ACTIONS.map(k => el('option', { value: k }, k))) as HTMLSelectElement;
    sel.value = String(value ?? '');
    sel.addEventListener('change', () => change(pair => setField(pair, ref, 'key', sel.value || undefined)));
    return el('div', { class: 'row' }, label, sel);
  }
  if (field === 'lang') {
    const sel = el('select', {}, el('option', { value: 'en' }, 'English'), el('option', { value: 'es' }, 'Spanish')) as HTMLSelectElement;
    sel.value = String(value ?? 'en');
    sel.addEventListener('change', () => change(pair => setField(pair, ref, 'lang', sel.value)));
    return el('div', { class: 'row' }, label, sel, el('span', { class: 'sub' }, 'the language the quotation was written in'));
  }
  if (field === 'year') {
    const input = el('input', { type: 'number', value: value === undefined ? '' : String(value), min: 1000, max: new Date().getFullYear(), style: 'width:90px' }) as HTMLInputElement;
    input.addEventListener('change', () => change(pair => setField(pair, ref, 'year', input.value === '' ? undefined : Number(input.value))));
    return el('div', { class: 'row' }, label, input);
  }
  const input = el('input', { type: 'text', value: String(value ?? ''), size: 34, placeholder: isRequired(layout, field) ? '' : 'optional' }) as HTMLInputElement;
  input.addEventListener('input', () => change(pair => setField(pair, ref, field, input.value), `${refKey(ref)}|${field}`));
  const budget = BUDGET[layout][field];
  const count = el('span', { class: 'count sub' });
  if (budget) counters.push(() => { const n = [...input.value].length; count.textContent = `${n}/${budget}`; count.className = `count sub ${n > budget ? 'over' : ''}`; });
  return el('div', { class: 'row' }, label, input, count);
}

function wordPair(ref: SlotRef, layout: FileLayout, field: string): HTMLElement {
  const budget = BUDGET[layout][field];
  const big = field === 'text';
  const col = (lang: Lang) => {
    const p = panelOf(S.pair[lang], ref);
    const ta = el('textarea', { rows: big ? (layout === 'quote' || layout === 'prose' ? 7 : 4) : 1, spellcheck: true, lang }) as HTMLTextAreaElement;
    ta.value = typeof p?.[field] === 'string' ? String(p[field]) : '';
    ta.placeholder = isRequired(layout, field) ? '' : 'optional';
    ta.addEventListener('input', () => change(pair => setField(pair, ref, field, ta.value, lang), `${refKey(ref)}|${field}|${lang}`));
    ta.dataset.field = field; ta.dataset.lang = lang;
    const count = el('span', { class: 'count' });
    counters.push(() => {
      if (!budget) { count.textContent = `${[...ta.value].length}`; return; }
      const n = measuredLength(lang, ta.value) ?? [...ta.value].length;
      const raw = [...ta.value].length;
      count.textContent = `${n}${n !== raw ? ` (${raw} + labels)` : ''} / ${budget}`;
      count.className = `count ${n > budget ? 'over' : n > budget * 0.92 ? 'near' : ''}`;
    });
    return el('div', {}, el('div', { class: 'lang' }, el('span', {}, lang === 'en' ? 'English' : 'Español'), count), ta);
  };
  const arrows = el('div', { class: 'arrows' },
    el('button', { title: 'Translate this field from English into Spanish', onclick: () => translateField(ref, field, 'en', 'es') }, '→'),
    el('button', { title: 'Translate this field from Spanish into English', onclick: () => translateField(ref, field, 'es', 'en') }, '←'),
  );
  const hint = field === 'text' && (layout === 'lesson' || layout === 'plate')
    ? el('span', { class: 'ph' }, `placeholders: ${PLACEHOLDER_ACTIONS.map(a => `{${a}}`).join(' ')}`) : el('span');
  hint.style.textTransform = 'none';
  return el('div', { class: 'field' }, el('div', { class: 'fname' }, el('span', {}, `${FIELD_NAME[field] ?? field}${isRequired(layout, field) ? '' : ' (optional)'}`), hint), el('div', { class: 'pair' }, col('en'), arrows, col('es')));
}

function renderCounters() { for (const c of counters) c(); }

function previews(ref: SlotRef): HTMLElement {
  const wrap = el('div', { class: 'previews' });
  for (const lang of LANGS) {
    const canvas = el('canvas', { width: PANEL_W, height: PANEL_H }) as HTMLCanvasElement;
    const cap = el('figcaption');
    previewCanvases.push({ lang, canvas, cap });
    wrap.append(el('figure', {}, canvas, cap));
  }
  void ref;
  return wrap;
}

function renderPreviews() {
  const ref = S.sel;
  if (!ref) return;
  for (const { lang, canvas, cap } of previewCanvases) {
    const shown = shownPanel(lang, ref);
    const report = carveCached(canvas, shown.panel, ref.page, lang, S.device);
    const device = devicesFor(shown.panel) ? ` · ${S.device}` : '';
    cap.replaceChildren(
      el('span', {}, `${lang === 'en' ? 'English' : 'Español'}${device}${shown.own ? '' : ` · falls back to ${shown.from}`}`),
      report.overflow.length ? el('span', { class: 'err' }, `does not fit: ${report.overflow.join(', ')}`) : report.missing.length ? el('span', { class: 'err' }, `image missing: ${report.missing.join(', ')}`) : el('span', {}, 'fits'),
    );
  }
}

function renderSlotProblems() {
  const box = document.getElementById('slot-problems');
  if (!box || !S.sel) return;
  const list = problemsOf(S.sel);
  box.replaceChildren(...(list.length ? [el('div', { class: 'problems' }, ...list.map(p => el('div', {}, p)))] : []));
}

// ── images ──

function imageThumb(id: string): HTMLElement {
  const ref = resolveImage(id);
  if (ref && ref.kind !== 'icon') return el('img', { src: `/${ref.file}`, alt: id, onerror: (e: Event) => { (e.target as HTMLImageElement).style.opacity = '.2'; } });
  const c = el('canvas', { width: PANEL_W, height: PANEL_H }) as HTMLCanvasElement;
  if (ref) carve(c, { id: '', layout: 'image', image: id }, 1, 'en', 'keyboard');
  return c;
}

function imagePicker(current: string, done: (id: string) => void) {
  const all = [...knownImageIds()].sort((a, b) => {
    const rank = (s: string) => (s.startsWith('lesson/') ? 0 : s.startsWith('bestiary/') ? 1 : 2);
    return rank(a) - rank(b) || a.localeCompare(b);
  });
  const search = el('input', { type: 'search', placeholder: 'Filter images…', style: 'width:100%' }) as HTMLInputElement;
  const grid = el('div', { class: 'imggrid' });
  const draw = () => {
    const q = search.value.trim().toLowerCase();
    grid.replaceChildren(...all.filter(id => !q || id.includes(q)).slice(0, 240).map(id => el('button', {
      class: id === current ? 'on' : '',
      onclick: () => { dlg.close(); done(id); },
    }, imageThumb(id), id)));
  };
  search.addEventListener('input', draw);
  const dlg = openDialog('Choose an image', [
    el('div', { class: 'muted' }, `${LESSON_IMAGES.length} lesson captures, ${BESTIARY_PORTRAITS.length} portraits and the game’s icons (icon/item, icon/potion, icon/heart). A lesson or plate shows only the centre of the image.`),
    search, grid,
  ], [{ label: 'Cancel' }]);
  draw();
  search.focus();
}

// ── navigation ──

function goto(page: PageSel) {
  if (!navigationPages().includes(page)) return;
  S.page = page;
  if (S.sel && S.sel.page !== page) S.sel = { page, room: S.sel.room, side: S.sel.side };
  remember();
  renderAll();
}
function step(d: number) {
  const pages = navigationPages();
  goto(pages[Math.max(0, Math.min(pages.length - 1, pages.indexOf(S.page) + d))]);
}
function select(ref: SlotRef) {
  S.sel = ref;
  renderGrid(); renderInspector();
}

function renderAll() {
  renderTop(); renderPageList(); renderPageHead(); renderGrid(); renderInspector();
}

// ── translation ──

interface TItem { key: string; text: string; field: string; layout: string; budget?: number }

async function requestTranslation(from: Lang, to: Lang, items: TItem[]): Promise<Map<string, string>> {
  const res = await fetch('/__book/translate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ from, to, items }) });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `translation failed (${res.status})`);
  return new Map((body.items as { key: string; text: string }[]).map(i => [i.key, i.text]));
}

/** Translates the word fields of some slots from one language to the other. `scope` 'missing' leaves done fields alone. */
async function translateSlots(refs: SlotRef[], from: Lang, to: Lang, scope: 'all' | 'missing'): Promise<number> {
  const items: TItem[] = [];
  for (const ref of refs) {
    const src = panelOf(S.pair[from], ref);
    if (!src) continue;
    const layout = src.layout as FileLayout;
    const fields = scope === 'missing' ? untranslated(S.pair, ref, to) : wordFields(layout).filter(f => typeof src[f] === 'string' && src[f] !== '');
    for (const field of fields) items.push({ key: `${refKey(ref)}|${field}`, text: String(src[field]), field, layout, budget: BUDGET[layout][field] });
  }
  if (items.length === 0) { toast('Nothing to translate.'); return 0; }
  const t = toast(`Translating ${items.length} field${items.length > 1 ? 's' : ''} ${from.toUpperCase()} → ${to.toUpperCase()}…`, false, 0);
  try {
    const out = new Map<string, string>();
    for (let i = 0; i < items.length; i += 40) for (const [k, v] of await requestTranslation(from, to, items.slice(i, i + 40))) out.set(k, v);
    let n = 0;
    change(pair => {
      for (const item of items) {
        const text = out.get(item.key);
        if (!text) continue;
        const [page, room, side, field] = item.key.split('|');
        const ref: SlotRef = { page: page === 'easy' ? 'easy' : Number(page), room: room as RoomKey, side: side as Side };
        setField(pair, ref, field, text, to);
        n++;
      }
    });
    t.remove();
    renderInspector();
    toast(`Translated ${n} field${n === 1 ? '' : 's'}. Read them: a machine translation is a draft (Ctrl+Alt+Z undoes it).`);
    return n;
  } catch (e) {
    t.remove();
    toast(String((e as Error).message ?? e), true);
    if (/key/i.test(String(e))) openSettings();
    return 0;
  }
}

function translateField(ref: SlotRef, field: string, from: Lang, to: Lang) {
  const src = panelOf(S.pair[from], ref);
  if (!src || typeof src[field] !== 'string' || src[field] === '') { toast('The source field is empty.'); return; }
  const layout = src.layout as FileLayout;
  const t = toast('Translating…', false, 0);
  requestTranslation(from, to, [{ key: 'one', text: String(src[field]), field, layout, budget: BUDGET[layout][field] }])
    .then(out => {
      t.remove();
      const text = out.get('one');
      if (!text) throw new Error('no translation came back');
      change(pair => setField(pair, ref, field, text, to));
      renderInspector();
    })
    .catch(e => { t.remove(); toast(String(e.message ?? e), true); if (/key/i.test(String(e))) openSettings(); });
}

function translatePageDialog(fromDefault: Lang = 'en') {
  const from = el('select', {}, el('option', { value: 'en' }, 'English → Spanish'), el('option', { value: 'es' }, 'Spanish → English')) as HTMLSelectElement;
  from.value = fromDefault;
  const scope = el('select', {}, el('option', { value: 'missing' }, 'Only fields not translated yet (empty or identical)'), el('option', { value: 'all' }, 'Every field (overwrites)')) as HTMLSelectElement;
  const where = el('select', {}, el('option', { value: 'page' }, 'This page'), el('option', { value: 'book' }, 'The whole book')) as HTMLSelectElement;
  const dlg = openDialog('Translate', [
    el('div', { class: 'row' }, el('label', {}, 'Direction'), from),
    el('div', { class: 'row' }, el('label', {}, 'Fields'), scope),
    el('div', { class: 'row' }, el('label', {}, 'Where'), where),
    el('div', { class: 'muted' }, 'Uses the Gemini model set in Settings. Facts, ids, images and key caps are never touched; {placeholders} are kept. Every result can be undone.'),
  ], [{ label: 'Cancel' }, {
    label: 'Translate', primary: true, run: () => {
      dlg.close();
      const f = from.value as Lang;
      const refs = where.value === 'book'
        ? [...Array.from({ length: pageCount() }, (_, i) => allSlots(i + 1)).flat(), ...allSlots('easy')]
        : allSlots(S.page);
      void translateSlots(refs, f, other(f), scope.value as 'all' | 'missing');
    },
  }]);
}

// ── saving and loading ──

async function load(keepPage = false) {
  const res = await fetch('/__book/files', { cache: 'no-store' });
  if (!res.ok) throw new Error(`cannot read the book files (${res.status})`);
  const files = await res.json() as Record<Lang, FileMeta>;
  S.disk = files;
  S.pair = { en: JSON.parse(files.en.text) as RawBook, es: JSON.parse(files.es.text) as RawBook };
  S.undo = []; S.redo = []; S.lastEditKey = '';
  if (!keepPage || (typeof S.page === 'number' && S.page > pageCount())) S.page = 1;
  hideBanner();
  // every image the book uses, before the first carving, so the page appears whole
  const ids = new Set<string>();
  for (const lang of LANGS) for (const p of S.pair[lang].pages) for (const slot of Object.values(p.panels)) for (const panel of Object.values(slot ?? {})) if (panel) panelImageIds(panel as unknown as Panel).forEach(i => ids.add(i));
  await panelImages.preload(ids);
  invalidateCarvings();
  validate();
  renderAll();
}

async function save(): Promise<boolean> {
  if (S.saving) return false;
  validate();
  if (S.problems.length && !confirm(`The book has ${S.problems.length} problem${S.problems.length > 1 ? 's' : ''}; the game refuses to start with a book that does not validate. Save anyway?`)) return false;
  S.saving = true;
  try {
    renumber(S.pair);
    const out = formatted();
    const res = await fetch('/__book/files', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(out) });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error ?? `save failed (${res.status})`);
    S.disk = { en: { ...S.disk.en, text: out.en, mtime: body.en.mtime }, es: { ...S.disk.es, text: out.es, mtime: body.es.mtime } };
    toast('Saved book.en.json and book.es.json.');
    renderTop();
    return true;
  } catch (e) {
    toast(String((e as Error).message ?? e), true);
    return false;
  } finally { S.saving = false; }
}

/** The files changed on disk (a pull, another editor): reload when nothing is unsaved, else ask. */
async function checkDisk() {
  if (!S.disk) return;
  const res = await fetch('/__book/files', { cache: 'no-store' }).catch(() => undefined);
  if (!res?.ok) return;
  const files = await res.json() as Record<Lang, FileMeta>;
  if (files.en.text === S.disk.en.text && files.es.text === S.disk.es.text) return;
  if (!isDirty()) { await load(true); toast('The book files changed on disk: reloaded.'); return; }
  showBanner('The book files changed on disk while you have unsaved changes.', [
    { label: 'Load the files (lose my changes)', run: () => void load(true) },
    { label: 'Keep mine (saving overwrites)', run: () => { S.disk = { en: { ...files.en }, es: { ...files.es } }; hideBanner(); renderTop(); } },
  ]);
}

function reloadFromDisk() {
  if (isDirty() && !confirm('Discard the unsaved changes and load the files from disk?')) return;
  void load(true);
}

function openGallery() {
  const q = S.page === 'easy' ? '' : generated(S.page) ? `&reading=1&page=${readingNumber(S.page)}`
    : S.page < GUIDE_FIRST ? `&page=${S.page}`
    : `&reading=1&page=${S.page + TOTAL_GUIDE_PAGES}`;
  if (isDirty()) toast('The gallery shows the saved book: save first to see your changes there.');
  window.open(`/?gallery=book${q}&device=${S.device}`, '_blank');
}

// ── whole-book check ──

async function checkAll() {
  const t = toast('Carving every panel…', false, 0);
  await new Promise(r => setTimeout(r, 30));
  const c = document.createElement('canvas');
  const found: { ref: SlotRef; text: string }[] = [];
  const devices: Device[] = ['keyboard', 'gamepad', 'touch'];
  for (const lang of LANGS) {
    const b = book(lang);
    const pages = navigationPages();
    for (const page of pages) {
      if (generated(page)) await panelImages.preload(allSlots(page).flatMap(ref => panelImageIds(generatedPanel(lang, ref))));
      for (const ref of allSlots(page)) {
        const panel = generated(page) ? generatedPanel(lang, ref) : panelOf(b, ref) as unknown as Panel | undefined;
        if (!panel) continue;
        for (const device of devicesFor(panel) ? devices : ['keyboard' as Device]) {
          const r = carve(c, panel, page, lang, device);
          if (r.overflow.length) found.push({ ref, text: `${cardId(ref)} · ${lang} · ${devicesFor(panel) ? device : 'every device'}: ${r.overflow.join(', ')} does not fit` });
          if (r.missing.length && device === 'keyboard') found.push({ ref, text: `${cardId(ref)} · ${lang}: image missing ${r.missing.join(', ')}` });
        }
      }
    }
  }
  t.remove();
  listDialog(`Whole book: ${found.length ? `${found.length} panel${found.length > 1 ? 's' : ''} to look at` : 'every panel fits'}`, found);
}

function showProblems() {
  validate();
  listDialog(S.problems.length ? `${S.problems.length} validator problem${S.problems.length > 1 ? 's' : ''}` : 'The book validates', S.problems.map(text => {
    const t = problemTarget(text);
    const ref = t.page !== undefined && t.room && t.side ? { page: t.page, room: t.room, side: t.side } : undefined;
    return { ref, page: t.page, text };
  }));
}

function listDialog(title: string, items: { ref?: SlotRef; page?: PageSel; text: string }[]) {
  const list = el('div', { class: 'list' }, ...items.map(i => el('div', {
    onclick: () => { dlg.close(); if (i.ref) { goto(i.ref.page); select(i.ref); } else if (i.page !== undefined) goto(i.page); },
  }, i.text)));
  const dlg = openDialog(title, [items.length ? list : el('div', { class: 'muted' }, 'Nothing to report.')], [{ label: 'Close', primary: true }]);
}

// ── adding a page ──

/**
 * A new page of either kind, before or after the page shown. Tutorial pages stay inside the prologue (after page 1,
 * before the first book page); book pages stay after it. A tutorial page moves every book page one on, so the dialog
 * names what the code must follow (FIRST_BOOK_PAGE and the page achievements, sotano-book §10).
 */
function addPageDialog() {
  if (generated(S.page)) return;
  const here = S.page === 'easy' ? pageCount() : S.page;
  const tutorials = tutorialCount(S.pair.en);
  const kind = el('select', {}, el('option', { value: 'book' }, 'Book page'), el('option', { value: 'tutorial' }, 'Tutorial page')) as HTMLSelectElement;
  kind.value = typeof S.page === 'number' && S.page <= tutorials ? 'tutorial' : 'book';
  const where = el('select', {},
    el('option', { value: 'before' }, `Before page ${here}`),
    el('option', { value: 'after' }, `After page ${here}`),
  ) as HTMLSelectElement;
  where.value = 'after';
  const id = el('input', { type: 'text', size: 26 }) as HTMLInputElement;
  const blank = el('input', { type: 'checkbox', checked: true }) as HTMLInputElement;
  const blankRow = el('div', { class: 'row' }, el('label', {}, 'Blank'), blank, el('span', { class: 'muted' }, 'slots it leaves out show an empty slab (else they fall back to page 1)'));
  const note = el('div', { class: 'muted' });
  const err = el('div', { style: 'color:var(--red);min-height:1.2em' });
  const index = () => (where.value === 'before' ? here - 1 : here);
  const refresh = () => {
    const tutorial = kind.value === 'tutorial';
    blankRow.style.display = tutorial ? 'none' : '';
    if (!id.dataset.touched) id.value = freshPageId(S.pair, tutorial ? `tutorial-${index() + 1}` : 'book-new');
    const at = index();
    const ok = tutorial ? at >= 1 && at <= tutorials : at >= tutorials;
    err.textContent = ok ? '' : tutorial
      ? `A tutorial page goes after page 1 and before the first book page (page ${tutorials + 1}).`
      : `A book page goes after the tutorial (from page ${tutorials + 1}).`;
    note.textContent = tutorial
      ? `It becomes page ${at + 1}${at >= 2 ? ', with a pending prose panel in each of the 22 slots (tutorial pages from 3 on fill every slot)' : ''}. Every later page moves one on and its panel ids change. The book will start on page ${tutorials + 2}: the code must follow — FIRST_BOOK_PAGE (src/game/roots-book.ts), the first-page achievement and its text, the tests and TUTORIAL-PAGES (sotano-book §10).`
      : `It becomes page ${at + 1}. Every later page moves one on and its panel ids change.`;
    return ok;
  };
  id.addEventListener('input', () => { id.dataset.touched = '1'; });
  kind.addEventListener('change', refresh);
  where.addEventListener('change', refresh);
  const dlg = openDialog('Add a page', [
    el('div', { class: 'row' }, el('label', {}, 'Kind'), kind),
    el('div', { class: 'row' }, el('label', {}, 'Where'), where),
    el('div', { class: 'row' }, el('label', {}, 'Page id'), id),
    blankRow, note, err,
  ], [{ label: 'Cancel' }, {
    label: 'Add page', primary: true, run: () => {
      if (!refresh()) return;
      const name = id.value.trim();
      if (!/^[a-z0-9-]+$/.test(name) || S.pair.en.pages.some(p => p.id === name)) { err.textContent = 'The id is lower-case letters, digits and dashes, and not used by another page.'; return; }
      const at = index();
      dlg.close();
      if (kind.value === 'tutorial') change(pair => addTutorialPage(pair, at, name));
      else change(pair => addBookPage(pair, at, name, blank.checked));
      goto(at + 1);
    },
  }]);
  refresh();
}

// ── publishing (publish.mjs): a pull request into develop, then the merge ──

interface PublishStatus { branch: string; changed: boolean; ids: string[]; lines: string[]; pagesBefore: number; pagesAfter: number; lastPr: { number: number; url: string; branch: string } | null }
interface PrStatus { number: number; url: string; state: string; title: string; mergeable: string; mergeState: string; checks: { passing: number; failing: number; pending: number; failed: string[] } }

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { cache: 'no-store', ...init, headers: { 'content-type': 'application/json' } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `${path} failed (${res.status})`);
  return body as T;
}

async function openPublish() {
  if (isDirty()) {
    if (!confirm('Publishing sends the saved book. Save your changes first?')) return;
    if (!(await save())) return;
  }
  const body = el('div', {}, el('div', { class: 'muted' }, 'Reading what changed…'));
  openDialog('Publish the book', [body], [{ label: 'Close' }]);
  let status: PublishStatus;
  try { status = await api<PublishStatus>('/__book/publish'); }
  catch (e) { body.replaceChildren(el('div', { style: 'color:var(--red)' }, String((e as Error).message))); return; }

  const message = el('input', { type: 'text', size: 48, placeholder: 'Commit subject (optional): Change the book' }) as HTMLInputElement;
  const prBox = el('div');
  const openBtn = el('button', { class: 'primary', disabled: !status.changed }, 'Open pull request') as HTMLButtonElement;

  const showPr = async (number: number): Promise<void> => {
    prBox.replaceChildren(el('div', { class: 'muted' }, `Reading pull request #${number}…`));
    let pr: PrStatus;
    try { pr = await api<PrStatus>(`/__book/pr?number=${number}`); }
    catch (e) { prBox.replaceChildren(el('div', { style: 'color:var(--red)' }, String((e as Error).message))); return; }
    const c = pr.checks;
    const ready = pr.state === 'OPEN' && c.failing === 0 && c.pending === 0 && pr.mergeable !== 'CONFLICTING';
    const merge = el('button', { class: 'primary', disabled: !ready }, 'Merge into develop') as HTMLButtonElement;
    const auto = el('button', {
      disabled: pr.state !== 'OPEN' || ready || c.failing > 0,
      title: 'GitHub merges it by itself once CI passes (the repository must allow auto-merge)',
    }, 'Merge when CI passes') as HTMLButtonElement;
    const doMerge = async (autoMerge: boolean) => {
      if (!confirm(autoMerge ? `Merge #${pr.number} into develop as soon as CI passes?` : `Merge #${pr.number} into develop now?`)) return;
      merge.disabled = auto.disabled = true;
      try {
        const after = await api<PrStatus>('/__book/merge', { method: 'POST', body: JSON.stringify({ number: pr.number, auto: autoMerge }) });
        toast(after.state === 'MERGED' ? `#${pr.number} is in develop.` : `#${pr.number} will merge when CI passes.`);
      } catch (e) { toast(String((e as Error).message), true); }
      void showPr(pr.number);
    };
    merge.addEventListener('click', () => void doMerge(false));
    auto.addEventListener('click', () => void doMerge(true));
    const state = pr.state === 'MERGED' ? 'merged into develop ✓'
      : pr.state === 'CLOSED' ? 'closed'
      : c.failing ? `CI failed: ${c.failed.join(', ')}`
      : c.pending ? `CI running (${c.passing} passed, ${c.pending} running)`
      : pr.mergeable === 'CONFLICTING' ? 'has conflicts with develop'
      : 'CI passed, ready to merge';
    prBox.replaceChildren(
      el('div', { class: 'row' }, el('label', {}, 'Pull request'), el('a', { href: pr.url, target: '_blank', style: 'color:var(--accent)' }, `#${pr.number} ${pr.title}`)),
      el('div', { class: 'row' }, el('label', {}, 'State'), el('span', { style: c.failing ? 'color:var(--red)' : pr.state === 'MERGED' ? 'color:var(--green)' : '' }, state)),
      el('div', { class: 'row' }, el('label', {}), el('button', { onclick: () => void showPr(pr.number) }, 'Refresh'), merge, auto),
      pr.state === 'MERGED' ? el('div', { class: 'muted' }, 'Develop has it now. This checkout still shows the change as an uncommitted edit of the two book files, with the same content: pull develop here when you can.') : el('span'),
    );
  };

  openBtn.addEventListener('click', async () => {
    openBtn.disabled = true;
    openBtn.textContent = 'Publishing… (fetching develop, running the book tests)';
    try {
      const out = await api<{ url: string; number: number }>('/__book/publish', { method: 'POST', body: JSON.stringify({ message: message.value }) });
      toast(`Pull request #${out.number} opened.`);
      openBtn.textContent = 'Opened';
      void showPr(out.number);
    } catch (e) {
      openBtn.disabled = false;
      openBtn.textContent = 'Open pull request';
      prBox.replaceChildren(el('pre', { style: 'color:var(--red);white-space:pre-wrap;max-height:40vh;overflow:auto' }, String((e as Error).message)));
    }
  });

  body.replaceChildren(
    el('div', { class: 'muted', style: 'max-width:640px' }, `A new branch from the latest develop gets the saved book’s changes (against this checkout’s last commit, on ${status.branch}), the changelog line, which names only the action, and the book tests. Then it is pushed and opened as a pull request into develop. Nothing is committed in this checkout.`),
    el('div', { class: 'row' }, el('label', {}, 'Changes'), el('span', {}, status.changed
      ? `${status.ids.length} panel${status.ids.length === 1 ? '' : 's'}${status.pagesAfter !== status.pagesBefore ? `, pages ${status.pagesBefore} → ${status.pagesAfter}` : ''}`
      : 'none: the saved book is the same as this checkout’s last commit')),
    status.changed ? el('div', { class: 'muted', style: 'max-height:90px;overflow:auto;max-width:640px' }, status.ids.join(', ')) : el('span'),
    status.changed ? el('div', { class: 'row' }, el('label', {}, 'Changelog'), el('span', {}, status.lines.join(' '))) : el('span'),
    el('div', { class: 'row' }, el('label', {}, 'Message'), message),
    el('div', { class: 'row' }, el('label', {}), openBtn),
    prBox,
  );
  if (status.lastPr) void showPr(status.lastPr.number);
}

// ── settings ──

async function openSettings() {
  const res = await fetch('/__book/settings');
  const s = await res.json() as { hasKey: boolean; fromEnv: boolean; model: string; defaultModel: string; file: string };
  const key = el('input', { type: 'password', placeholder: s.hasKey ? (s.fromEnv ? 'set by GEMINI_API_KEY' : 'saved — type to replace') : 'paste your Gemini API key', size: 44 }) as HTMLInputElement;
  const model = el('input', { type: 'text', value: s.model, size: 30 }) as HTMLInputElement;
  const dlg = openDialog('Settings', [
    el('div', { class: 'row' }, el('label', {}, 'Gemini API key'), key),
    el('div', { class: 'row' }, el('label', {}, 'Model'), model, el('button', { class: 'small', onclick: () => { model.value = s.defaultModel; } }, 'default')),
    el('div', { class: 'muted' }, `The key is kept on this computer only, in ${s.file}, never in the repository, and never reaches the page. A small, cheap model (a Flash Lite) is enough for panel texts. Get a key at aistudio.google.com.`),
  ], [
    { label: 'Cancel' },
    { label: 'Remove key', run: async () => { await postSettings({ geminiKey: '' }); dlg.close(); toast('Key removed.'); } },
    {
      label: 'Save', primary: true, run: async () => {
        const body: Record<string, string> = { model: model.value };
        if (key.value.trim()) body.geminiKey = key.value.trim();
        await postSettings(body);
        dlg.close();
        toast('Settings saved.');
      },
    },
  ]);
}
async function postSettings(body: Record<string, string>) {
  await fetch('/__book/settings', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
}

// ── dialogs, toasts, banner ──

interface DialogButton { label: string; primary?: boolean; run?: () => void | Promise<void> }
function openDialog(title: string, body: HTMLElement[], buttons: DialogButton[]): HTMLDialogElement {
  const dlg = $<HTMLDialogElement>('#dialog');
  dlg.replaceChildren(el('h3', {}, title), ...body, el('div', { class: 'buttons' }, ...buttons.map(b => el('button', {
    class: b.primary ? 'primary' : '',
    onclick: () => { if (b.run) void b.run(); else dlg.close(); },
  }, b.label))));
  if (!dlg.open) dlg.showModal();
  return dlg;
}

function toast(text: string, err = false, ms = 4200): HTMLElement {
  const t = el('div', { class: `toast ${err ? 'err' : ''}` }, text);
  $('#toasts').append(t);
  if (ms) setTimeout(() => t.remove(), err ? ms * 1.6 : ms);
  return t;
}

function showBanner(text: string, actions: { label: string; run: () => void }[]) {
  const b = $('#banner');
  b.replaceChildren(el('span', {}, text), ...actions.map(a => el('button', { onclick: a.run }, a.label)));
  b.hidden = false;
}
function hideBanner() { $('#banner').hidden = true; }

// ── wiring ──

function wire() {
  $('#prev').addEventListener('click', () => step(-1));
  $('#next').addEventListener('click', () => step(1));
  $<HTMLSelectElement>('#jump').addEventListener('change', e => {
    const v = (e.target as HTMLSelectElement).value;
    goto(v === 'easy' ? 'easy' : Number(v));
  });
  document.querySelectorAll<HTMLButtonElement>('#view-lang button').forEach(b => b.addEventListener('click', () => {
    S.view = b.dataset.v as ViewLang; remember(); renderTop(); renderGrid();
  }));
  $<HTMLSelectElement>('#device').addEventListener('change', e => { S.device = (e.target as HTMLSelectElement).value as Device; remember(); renderGrid(); renderPreviews(); });
  $<HTMLInputElement>('#zoom').addEventListener('input', e => { S.zoom = Number((e.target as HTMLInputElement).value); remember(); renderGrid(); });
  $('#undo').addEventListener('click', undo);
  $('#redo').addEventListener('click', redo);
  $('#save').addEventListener('click', () => void save());
  $('#settings-btn').addEventListener('click', () => void openSettings());
  $('#publish').addEventListener('click', () => void openPublish());
  $('#problems-btn').addEventListener('click', showProblems);
  $('#check-all').addEventListener('click', () => void checkAll());
  $<HTMLInputElement>('#search').addEventListener('input', e => { S.search = (e.target as HTMLInputElement).value; renderPageList(); renderGrid(); });

  $('#page-add').addEventListener('click', () => addPageDialog());
  $('#page-dup').addEventListener('click', () => {
    if (typeof S.page !== 'number' || generated(S.page)) return;
    const index = S.page - 1;
    change(pair => duplicatePage(pair, index));
    goto(index + 2);
  });
  $('#page-up').addEventListener('click', () => {
    if (typeof S.page !== 'number' || S.page <= 1) return;
    const index = S.page - 1;
    change(pair => movePage(pair, index, index - 1));
    goto(index);
  });
  $('#page-down').addEventListener('click', () => {
    if (typeof S.page !== 'number' || generated(S.page) || S.page >= pageCount()) return;
    const index = S.page - 1;
    change(pair => movePage(pair, index, index + 1));
    goto(index + 2);
  });
  $('#page-del').addEventListener('click', () => {
    if (typeof S.page !== 'number' || S.page <= 1) return;
    const index = S.page - 1;
    const page = S.pair.en.pages[index];
    if (!confirm(`Delete page ${S.page} (${page.id}) in both languages? Every later page moves up one and its panel ids change. Undo brings it back until you save.`)) return;
    change(pair => deletePage(pair, index));
    goto(Math.min(index + 1, pageCount()));
  });

  window.addEventListener('keydown', e => {
    const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement;
    const electron = navigator.userAgent.includes('Electron');
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && !electron) { e.preventDefault(); void save(); }
    else if (e.altKey && e.key === 'ArrowLeft' && !electron) { e.preventDefault(); step(-1); }
    else if (e.altKey && e.key === 'ArrowRight' && !electron) { e.preventDefault(); step(1); }
    else if (!typing && !e.altKey && !e.ctrlKey && (e.key === 'PageUp' || e.key === 'PageDown')) { e.preventDefault(); step(e.key === 'PageUp' ? -1 : 1); }
    else if (!typing && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !electron) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
  });
  window.addEventListener('beforeunload', e => { if (!navigator.userAgent.includes('Electron') && isDirty()) e.preventDefault(); });
  document.querySelectorAll<HTMLAnchorElement>('nav.modes a').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    goMode(a.dataset.mode as 'book' | 'practices');
  }));
  window.addEventListener('focus', () => void checkDisk());

  const ids = el('datalist', { id: 'image-ids' }, ...[...knownImageIds()].sort().map(id => el('option', { value: id })));
  document.body.append(ids);
}

/** The other mode of the editor (practices.html); nothing unsaved is left behind by accident. */
function goMode(mode: 'book' | 'practices') {
  if (mode === 'book') return;
  if (isDirty() && !confirm('The book has unsaved changes. Leave without saving them?')) return;
  location.href = './practices.html';
}

// what the window remembers between sessions: the view, not the book
function remember() {
  try { localStorage.setItem('book-editor.view', JSON.stringify({ view: S.view, device: S.device, zoom: S.zoom, page: S.page, canonicalBook: true })); } catch { /* private mode */ }
}
function recall(): boolean {
  let canonicalBook = false;
  try {
    const v = JSON.parse(localStorage.getItem('book-editor.view') ?? '{}');
    if (v.view) S.view = v.view;
    if (v.device) S.device = v.device;
    if (v.zoom) S.zoom = v.zoom;
    if (v.page) S.page = v.page;
    canonicalBook = v.canonicalBook === true;
  } catch { /* nothing remembered */ }
  $<HTMLSelectElement>('#device').value = S.device;
  $<HTMLInputElement>('#zoom').value = String(S.zoom);
  return canonicalBook;
}

// for the desktop window's menu (main.cjs) and for scripts
(window as unknown as { __editor: unknown }).__editor = {
  save, undo, redo, step, reloadFromDisk, openGallery, openSettings, openPublish, goMode,
  dirty: () => isDirty(),
  translatePage: (from: Lang) => translatePageDialog(from),
  state: () => S,
};

async function start() {
  wire();
  const canonicalBook = recall();
  const remembered = S.page;
  const params = new URLSearchParams(location.search);
  const explicit = Number(params.get('page'));
  const lang = params.get('lang');
  if (lang === 'es' || lang === 'en') S.view = lang;
  await load();
  let page = remembered;
  if (Number.isInteger(explicit) && explicit >= 1 && explicit <= pageCount()) page = explicit;
  else if (params.get('reading') === '1') page = S.pair.en.pages.findIndex(p => p.id === 'book-epigraph') + 2;
  else if (!canonicalBook && typeof remembered === 'number' && remembered >= GUIDE_FIRST) {
    const range = bookProgressRanges(book('en') as unknown as Book);
    const migrated = range?.findIndex(r => remembered <= r.last) ?? -1;
    if (range) page = migrated < 0 ? pageCount() : migrated + 1;
  }
  if (page === 'easy' || (typeof page === 'number' && page <= pageCount())) S.page = page;
  renderAll();
  window.addEventListener('beforeunload', remember);
}

start().catch(e => {
  document.body.replaceChildren(el('pre', { style: 'padding:20px;color:#f88;white-space:pre-wrap' }, `The editor could not start:\n${(e as Error).stack ?? e}`));
});

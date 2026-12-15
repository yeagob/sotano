// The practices editor (tools/book-editor/README.md, "Practices"): every practice of the game's catalogue, its words in
// English and Spanish and the numbers of its stat modifiers, edited here and written back into its own file and the two
// catalogs by the local server (practices-data.mjs), which changes only the literals that changed. The two places a
// player reads a practice, the card when it is taken and its detail in the pause menu's inventory, are drawn with the
// game's own markup (src/game/practice-card.ts) and stylesheet (index.html), in both languages.

import { HUD_ICONS } from '../../../src/content/hud-icons';
import { CHAKRA_LOOK, CHAKRAS, isChakra, chakraPublicId, type ChakraId } from '../../../src/content/chakras';
import { ITEMS, ITEM_BY_ID } from '../../../src/content/items';
import { BASE_STATS, STAT_LIMITS, computeStats, diffStats, fmtStat, statLabel, type StatLayer, type StatName } from '../../../src/core/stats';
import { practiceBannerHtml, practiceDetailHtml } from '../../../src/game/practice-card';
import { locale, setLocale } from '../../../src/i18n';
import { EN } from '../../../src/i18n/locales/en';
import type { Device } from '../../../src/input/bindings';
import { copyMods, type ItemDef } from '../../../src/items/types';
import { validateItem } from '../../../src/items/validate';
import { applyPaletteCss, iconDataUrl, qualityStars } from '../../../src/render/icons';

type Lang = 'en' | 'es';
const LANGS: Lang[] = ['en', 'es'];
const other = (l: Lang): Lang => (l === 'en' ? 'es' : 'en');

interface Mod { stat: StatName; layer: StatLayer; value: number }
interface Words { name?: string; description?: string; effect?: string; inspiredBy?: string; quote?: string; lesson?: string; messages: Record<string, string> }
interface Practice {
  id: string; file: string; en: Words; es: Words;
  quality: number; pools: Record<string, number>; tags: string[]; path: ChakraId | null; rarity: string | null;
  stats: Mod[] | null; hasStats: boolean;
  copyStats?: Mod[][] | null;
  stack?: { max: number; stats: Mod[] } | null;
  hooks: { event: string; id: string | null }[];
  echoes: Record<string, number[]>;
  onGain: boolean;
}

/** The word fields, in the order the cards read them, with where each one lives. */
const WORD_FIELDS: { key: keyof Omit<Words, 'messages'>; label: string; where: string; big?: boolean }[] = [
  { key: 'name', label: 'Name', where: 'card · inventory' },
  { key: 'description', label: 'Meaning', where: 'card · inventory “In the game”', big: true },
  { key: 'effect', label: 'Effect (with the numbers)', where: 'card · inventory “In the game”', big: true },
  { key: 'inspiredBy', label: 'Inspired by (credit)', where: 'card · inventory “Teaching”' },
  { key: 'quote', label: 'Teaching: the phrase', where: 'inventory “Teaching”', big: true },
  { key: 'lesson', label: 'Teaching: how to live it', where: 'inventory “Teaching”', big: true },
];
const STAT_NAMES = Object.keys(BASE_STATS) as StatName[];
const LAYERS: StatLayer[] = ['add', 'mul', 'final'];
const PATHS: readonly ChakraId[] = CHAKRAS;
const BODIES = ['body', 'mind', 'emotion', 'will'] as const;
const bodiesOf = (p: Practice) => BODIES.filter(body => p.tags.includes(body));
const bodiesChanged = (a: Practice, b: Practice) => JSON.stringify(bodiesOf(a)) !== JSON.stringify(bodiesOf(b));
const PATH_LABEL = Object.fromEntries(CHAKRAS.map(c => [c, `${CHAKRA_LOOK[c].glyph} ${EN.messages[`chakra.${c}`]}`])) as Record<ChakraId, string>;

// ── state ──

const S = {
  saved: new Map<string, Practice>(),
  cur: new Map<string, Practice>(),
  orphans: [] as string[],
  sel: '' as string,
  view: 'one' as 'one' | 'table',
  previewLang: 'both' as Lang | 'both',
  device: 'keyboard' as Device,
  search: '',
  path: '' as ChakraId | '',
  sortBy: 'name' as string,
  sortStat: '' as string,
  undo: [] as string[],
  redo: [] as string[],
  lastEditKey: '',
  lastEditAt: 0,
  saving: false,
  diskSig: '',
};

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector(sel) as T;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, unknown> = {}, ...kids: (Node | string | undefined | false | null)[]) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false || v === null) continue;
    if (k === 'class') e.className = String(v);
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v as EventListener);
    else if (k in e && typeof v !== 'string') (e as unknown as Record<string, unknown>)[k] = v;
    else e.setAttribute(k, String(v));
  }
  for (const kid of kids) if (kid !== undefined && kid !== false && kid !== null) e.append(kid);
  return e;
}

const practice = (id = S.sel) => S.cur.get(id);
const isDirty = (id: string) => JSON.stringify(S.cur.get(id)) !== JSON.stringify(S.saved.get(id));
const dirtyIds = () => [...S.cur.keys()].filter(isDirty);
const anyDirty = () => dirtyIds().length > 0;
const snapshot = () => JSON.stringify([...S.cur.entries()]);
const nameOf = (id: string) => S.cur.get(id)?.en.name ?? ITEM_BY_ID.get(id)?.name ?? id;

// ── the definition the cards draw: the game's own, with the edited numbers ──

function previewDef(p: Practice): ItemDef {
  const base = ITEM_BY_ID.get(p.id)!;
  const def: ItemDef = { ...base };
  if (p.hasStats && p.stats) def.stats = p.stats;
  if (p.copyStats) def.copyStats = p.copyStats;
  if (p.stack && base.stack) def.stack = { max: p.stack.max, stats: p.stack.stats };
  if (p.path) def.tags = [p.path, ...p.tags.filter(t => !isChakra(t))];
  return def;
}

/** The words a card shows in a language: the game falls back to English field by field (i18n/content.ts). */
function words(p: Practice, lang: Lang) {
  const w = p[lang], en = p.en;
  return {
    name: w.name ?? en.name ?? '',
    description: w.description ?? en.description ?? '',
    effect: w.effect ?? en.effect ?? '',
    inspiredBy: w.inspiredBy ?? en.inspiredBy,
    quote: w.quote ?? '',
    lesson: w.lesson ?? '',
  };
}

const withSource = (mods: readonly Mod[]) => mods.map(m => ({ ...m, source: 'editor' }));

/** What the card lists under the practice when it is taken: every stat it moves from the base sheet. */
function changesOf(def: ItemDef) {
  return diffStats(computeStats([]), computeStats(withSource(copyMods(def, 0))));
}

// ── checks ──

function problemsOf(p: Practice): string[] {
  const out: string[] = [];
  const def = previewDef(p);
  const t = words(p, 'en');
  try { out.push(...validateItem({ ...def, name: t.name, description: t.description, effect: t.effect, inspiredBy: t.inspiredBy })); } catch (e) { out.push(String(e)); }
  for (const lang of LANGS) {
    for (const f of WORD_FIELDS) {
      const v = p[lang][f.key];
      const need = f.key === 'quote' || f.key === 'lesson' || (f.key !== 'inspiredBy' && p.en[f.key] !== undefined) || (f.key === 'inspiredBy' && p.en.inspiredBy !== undefined);
      if (need && (v === undefined || v.trim() === '')) out.push(`${lang.toUpperCase()}: ${f.label.toLowerCase()} is missing`);
      if (v !== undefined && v !== v.trim()) out.push(`${lang.toUpperCase()}: ${f.label.toLowerCase()} has a leading or trailing space`);
    }
    for (const [k, v] of Object.entries(p.en.messages)) if (!p.es.messages[k] && lang === 'es') out.push(`ES: message “${k}” is missing (${v})`);
  }
  for (const m of allMods(p)) {
    if (!Number.isFinite(m.value)) out.push(`${m.stat}: the value is not a number`);
  }
  return out;
}

function allMods(p: Practice): Mod[] {
  return [...(p.stats ?? []), ...(p.copyStats ?? []).flat(), ...(p.stack?.stats ?? [])];
}

// ── changes and history ──

function change(fn: () => void, editKey = '') {
  const now = Date.now();
  const joins = editKey !== '' && editKey === S.lastEditKey && now - S.lastEditAt < 1500;
  if (!joins) { S.undo.push(snapshot()); if (S.undo.length > 200) S.undo.shift(); S.redo = []; }
  S.lastEditKey = editKey; S.lastEditAt = now;
  fn();
  if (editKey) { renderTop(); renderList(); renderPreviews(); renderChecks(); }
  else renderAll();
}
function restore(snap: string) { S.cur = new Map(JSON.parse(snap) as [string, Practice][]); S.lastEditKey = ''; renderAll(); }
function undo() { const s = S.undo.pop(); if (!s) return; S.redo.push(snapshot()); restore(s); }
function redo() { const s = S.redo.pop(); if (!s) return; S.undo.push(snapshot()); restore(s); }

// ── top bar and list ──

function renderTop() {
  document.querySelectorAll<HTMLButtonElement>('#view button').forEach(b => b.classList.toggle('on', b.dataset.v === S.view));
  document.querySelectorAll<HTMLButtonElement>('#view-lang button').forEach(b => b.classList.toggle('on', b.dataset.v === S.previewLang));
  $<HTMLButtonElement>('#undo').disabled = S.undo.length === 0;
  $<HTMLButtonElement>('#redo').disabled = S.redo.length === 0;
  const dirty = dirtyIds().length;
  const save = $<HTMLButtonElement>('#save');
  save.classList.toggle('dirty', dirty > 0);
  save.textContent = dirty ? `Save (${dirty})` : 'Save';
  const bad = [...S.cur.values()].filter(p => problemsOf(p).length).length;
  const pb = $<HTMLButtonElement>('#problems-btn');
  pb.textContent = bad ? `⚠ ${bad} practice${bad === 1 ? '' : 's'}` : '✓ valid';
  pb.className = `pill ${bad ? 'bad' : 'ok'}`;
  document.title = `${dirty ? '● ' : ''}The Roots — Practices editor`;
  $('main.practices').classList.toggle('wide', S.view === 'table');
}

function visibleIds(): string[] {
  const q = S.search.trim().toLowerCase();
  return [...S.cur.values()].filter(p => {
    if (S.path && p.path !== S.path) return false;
    if (!q) return true;
    if (p.id.includes(q)) return true;
    return LANGS.some(l => Object.values(p[l]).some(v => (typeof v === 'string' ? v : Object.values(v ?? {}).join(' ')).toLowerCase().includes(q)));
  }).sort((a, b) => nameOf(a.id).localeCompare(nameOf(b.id))).map(p => p.id);
}

function renderList() {
  const paths = $('#paths');
  paths.replaceChildren(
    el('button', { class: S.path === '' ? 'on' : '', onclick: () => { S.path = ''; renderList(); renderCenter(); } }, 'All'),
    ...PATHS.map(p => el('button', { class: S.path === p ? 'on' : '', title: PATH_LABEL[p], onclick: () => { S.path = p; renderList(); renderCenter(); } }, CHAKRA_LOOK[p].glyph)),
  );
  const ids = visibleIds();
  $('#practice-list').replaceChildren(...ids.map(id => {
    const p = S.cur.get(id)!;
    const def = ITEM_BY_ID.get(id)!;
    const bad = problemsOf(p).length > 0;
    return el('li', {
      class: [id === S.sel && S.view === 'one' ? 'on' : '', isDirty(id) ? 'dirty' : '', bad ? 'bad' : ''].join(' '),
      onclick: () => select(id),
      title: id,
    }, el('img', { src: iconDataUrl(def, 2), alt: '' }), el('span', { class: 'nm' }, nameOf(id), el('small', {}, p.es.name ?? '—')), el('span', { class: 'mk' }, bad ? '⚠' : qualityStars(p.quality).replace(/☆/g, '')));
  }));
  $('#practice-list li.on')?.scrollIntoView({ block: 'nearest' });
  $('#list-foot').textContent = `${ids.length} of ${S.cur.size} practices${S.orphans.length ? ` · not in the catalogue, not shown: ${S.orphans.join(', ')}` : ''}`;
}

function select(id: string) {
  S.sel = id;
  S.view = 'one';
  remember();
  renderAll();
}

// ── the practice ──

let checksBox: HTMLElement | null = null;
let warnBox: HTMLElement | null = null;

function renderCenter() {
  const box = $('#center');
  if (S.view === 'table') { box.replaceChildren(balanceTable()); return; }
  const p = practice();
  if (!p) { box.replaceChildren(el('p', { class: 'code-note' }, 'Choose a practice on the left.')); return; }
  const def = ITEM_BY_ID.get(p.id)!;
  const kids: HTMLElement[] = [];
  kids.push(el('h1', {}, el('img', { src: iconDataUrl(def, 4), alt: '' }), nameOf(p.id)));
  const pools = Object.entries(p.pools).map(([k, v]) => `${k} ${v}`).join(', ') || 'none';
  kids.push(el('div', { class: 'facts' },
    el('span', {}, 'Id ', el('b', {}, p.id)),
    el('span', {}, 'File ', el('b', {}, p.file)),
    el('span', { class: 'ro', title: 'Read only here: the quality decides which pedestals a practice can take, so it changes what every seed builds (sotano-items rule 19). Change it in the code, in an iteration that re-records the seed pins.' }, 'Quality ', el('b', {}, qualityStars(p.quality))),
    el('span', { class: 'ro', title: 'Read only here: the pools and their weights change what every seed builds (sotano-items rule 19).' }, 'Pools ', el('b', {}, pools)),
    el('label', { class: 'inline' }, 'Path ', el('select', { onchange: (e: Event) => { const v = (e.target as HTMLSelectElement).value as ChakraId; change(() => { p.path = v; }); } },
      ...PATHS.map(c => el('option', { value: c, selected: p.path === c }, `${PATH_LABEL[c]} (${chakraPublicId(c)})`)))),
    el('span', {}, 'Body ', ...BODIES.map(body => el('label', { class: 'inline' }, el('input', { type: 'checkbox', checked: p.tags.includes(body), onchange: (e: Event) => { const checked = (e.target as HTMLInputElement).checked; change(() => { p.tags = checked ? [...p.tags, body] : p.tags.filter(t => t !== body); }); } }), body))),
    p.rarity ? el('span', {}, 'Rarity ', el('b', {}, p.rarity)) : undefined,
  ));
  checksBox = el('div');
  kids.push(checksBox);

  // the words
  kids.push(el('h2', {}, el('span', {}, 'Texts'), el('span', { class: 'acts' },
    el('button', { class: 'small', onclick: () => void translatePractice(p.id, 'en', 'es') }, 'Translate EN → ES'),
    el('button', { class: 'small', onclick: () => void translatePractice(p.id, 'es', 'en') }, 'ES → EN'),
  )));
  for (const f of WORD_FIELDS) kids.push(wordPair(p, f.key, f.label, f.where, Boolean(f.big)));
  const msgKeys = Object.keys(p.en.messages);
  if (msgKeys.length) {
    kids.push(el('h2', {}, el('span', {}, 'Messages while you hold it')));
    kids.push(el('p', { class: 'code-note' }, 'Shown as a toast when the practice speaks (', el('code', {}, 'api.toast(id)'), '). Keep every ', el('code', {}, '{placeholder}'), ' as it is: the code fills it.'));
    for (const k of msgKeys) kids.push(messagePair(p, k));
  }

  // the numbers
  kids.push(el('h2', {}, el('span', {}, 'Stats'), el('span', { class: 'acts' },
    p.hasStats && p.stats ? el('button', { class: 'small', onclick: () => change(() => { p.stats!.push({ stat: 'damage', layer: 'add', value: 0 }); }) }, '+ Modifier') : undefined,
  )));
  if (!p.hasStats && !p.copyStats && !p.stack) kids.push(el('p', { class: 'code-note' }, 'This practice changes no stat: what it does is in its hooks.'));
  if (p.hasStats && p.stats === null) kids.push(el('p', { class: 'code-note' }, 'Its stats are computed in the code, so they are read only here.'));
  if (p.stats && p.stats.length) kids.push(modTable(p, p.stats, 'stats', true));
  if (p.copyStats) {
    p.copyStats.forEach((list, i) => {
      kids.push(el('p', { class: 'code-note' }, `Copy ${i + 1} adds:`));
      kids.push(modTable(p, list, `copy${i}`, false));
    });
    kids.push(el('p', { class: 'code-note' }, 'Each held copy adds its own list (copyStats). The number of copies is set in the code.'));
  }
  if (p.stack) {
    kids.push(el('p', { class: 'code-note' }, 'It stacks: each stack adds these once more, up to ', stackMax(p), ' stacks.'));
    kids.push(modTable(p, p.stack.stats, 'stack', true));
  } else if (p.stack === null) kids.push(el('p', { class: 'code-note' }, 'It stacks, but its stack is computed in the code.'));
  warnBox = el('div');
  kids.push(warnBox);

  // the behaviour in code
  if (p.hooks.length || p.onGain) {
    kids.push(el('h2', {}, el('span', {}, 'Behaviour in the code (read only)')));
    kids.push(el('p', { class: 'code-note' },
      ...p.hooks.map(h => el('span', {}, el('code', {}, h.event), h.id ? ` (${h.id})` : '', ' · ')),
      p.onGain ? el('span', {}, el('code', {}, 'onGain'), ' (once, when taken)') : '',
    ));
    kids.push(el('p', { class: 'code-note' }, 'What a hook does, and any number it uses, is changed in ', el('code', {}, p.file), '. The sandbox shows the change (', el('code', {}, 'npm run sandbox -- --check'), ').'));
  }
  box.replaceChildren(...kids);
  renderChecks();
}

function stackMax(p: Practice): HTMLElement {
  const input = el('input', { type: 'number', min: 1, step: 1, value: String(p.stack!.max), style: 'width:70px' }) as HTMLInputElement;
  input.addEventListener('change', () => {
    const n = Math.round(Number(input.value));
    if (!Number.isFinite(n) || n < 1) { input.value = String(p.stack!.max); return; }
    change(() => { p.stack!.max = n; });
  });
  return input;
}

function wordPair(p: Practice, key: keyof Omit<Words, 'messages'>, label: string, where: string, big: boolean): HTMLElement {
  const saved = S.saved.get(p.id)!;
  const col = (lang: Lang) => {
    const ta = el('textarea', { rows: big ? 3 : 1, spellcheck: true, lang }) as HTMLTextAreaElement;
    ta.value = p[lang][key] ?? '';
    const mark = () => {
      ta.classList.toggle('changed', (p[lang][key] ?? '') !== (saved[lang][key] ?? ''));
      ta.classList.toggle('missing', !(p[lang][key] ?? '').trim() && (key === 'quote' || key === 'lesson' || p.en[key] !== undefined));
    };
    mark();
    const count = el('span', {}, String([...ta.value].length));
    ta.addEventListener('input', () => {
      change(() => { p[lang][key] = ta.value; }, `${p.id}|${key}|${lang}`);
      count.textContent = String([...ta.value].length);
      mark();
    });
    return el('div', {}, el('div', { class: 'lang' }, el('span', {}, lang === 'en' ? 'English' : 'Español'), count), ta);
  };
  const arrows = el('div', { class: 'arrows' },
    el('button', { title: 'Translate this field from English into Spanish', onclick: () => void translateFields(p.id, [key], 'en', 'es') }, '→'),
    el('button', { title: 'Translate this field from Spanish into English', onclick: () => void translateFields(p.id, [key], 'es', 'en') }, '←'),
  );
  return el('div', { class: 'field' }, el('div', { class: 'fname' }, el('span', {}, label), el('span', { class: 'where' }, where)), el('div', { class: 'pair' }, col('en'), arrows, col('es')));
}

function messagePair(p: Practice, key: string): HTMLElement {
  const col = (lang: Lang) => {
    const ta = el('textarea', { rows: 1, lang }) as HTMLTextAreaElement;
    ta.value = p[lang].messages[key] ?? '';
    ta.addEventListener('input', () => change(() => { p[lang].messages[key] = ta.value; }, `${p.id}|msg|${key}|${lang}`));
    return el('div', {}, el('div', { class: 'lang' }, el('span', {}, lang === 'en' ? 'English' : 'Español')), ta);
  };
  return el('div', { class: 'field' }, el('div', { class: 'fname' }, el('span', {}, key), el('span', { class: 'where' }, 'toast')),
    el('div', { class: 'pair' }, col('en'), el('div'), col('es')));
}

/** A list of modifiers: stat, layer, value, and what the stat becomes from its base. */
function modTable(p: Practice, list: Mod[], name: string, canAddRemove: boolean): HTMLElement {
  const saved = S.saved.get(p.id)!;
  const savedList = name === 'stats' ? saved.stats : name === 'stack' ? saved.stack?.stats : saved.copyStats?.[Number(name.slice(4))];
  const rows = list.map((m, i) => {
    const stat = el('select', {}, ...STAT_NAMES.map(s => el('option', { value: s }, `${statLabel(s)} (${s})`))) as HTMLSelectElement;
    stat.value = m.stat;
    stat.addEventListener('change', () => change(() => { m.stat = stat.value as StatName; }));
    const layer = el('select', {}, ...LAYERS.map(l => el('option', { value: l }, l === 'add' ? '+ add' : l === 'mul' ? '× multiply' : '= set'))) as HTMLSelectElement;
    layer.value = m.layer;
    layer.addEventListener('change', () => change(() => { m.layer = layer.value as StatLayer; }));
    const value = el('input', { type: 'number', step: 'any', value: String(m.value) }) as HTMLInputElement;
    value.addEventListener('input', () => {
      const n = Number(value.value);
      if (value.value.trim() === '' || !Number.isFinite(n)) return;
      change(() => { m.value = n; }, `${p.id}|${name}|${i}`);
      res.replaceChildren(...result(m));
      tr.classList.toggle('changed', JSON.stringify(m) !== JSON.stringify(savedList?.[i]));
    });
    const res = el('td', { class: 'res' }, ...result(m));
    const lim = STAT_LIMITS[m.stat];
    const tr = el('tr', { class: JSON.stringify(m) !== JSON.stringify(savedList?.[i]) ? 'changed' : '' },
      el('td', {}, stat), el('td', {}, layer), el('td', {}, value), res,
      el('td', { class: 'code-note' }, lim ? `${lim[0]} – ${lim[1]}` : ''),
      el('td', {}, canAddRemove ? el('button', { class: 'small danger', title: 'Remove this modifier', onclick: () => change(() => { list.splice(i, 1); }) }, '✕') : ''),
    );
    return tr;
  });
  return el('table', { class: 'mods' }, el('tr', {}, el('th', {}, 'Stat'), el('th', {}, 'Layer'), el('th', {}, 'Value'), el('th', {}, 'Base → with it'), el('th', {}, 'Limits'), el('th')), ...rows);
}

/** "Base → with this modifier alone", formatted the game's way, flagged when the limits clamp it. */
function result(m: Mod): (string | HTMLElement)[] {
  const base = BASE_STATS[m.stat];
  const raw = m.layer === 'add' ? base + m.value : m.layer === 'mul' ? base * m.value : m.value;
  const after = computeStats(withSource([m]))[m.stat];
  const clamped = m.layer !== 'final' && Math.abs(after - raw) > 1e-9;
  const s = `${fmtStat(m.stat, base)} → ${fmtStat(m.stat, after)}`;
  return clamped ? [el('span', { class: 'res clamp', title: `The limits clamp it (it would be ${raw})` }, `${s} (clamped)`)] : [s];
}

/** When a number moved: the same number left elsewhere in the code, and the effect texts that still say the old one. */
function numberWarnings(p: Practice): HTMLElement {
  const saved = S.saved.get(p.id)!;
  const box = el('div');
  const pairs: [Mod | undefined, Mod][] = [];
  const zip = (a: Mod[] | undefined | null, b: Mod[] | undefined | null) => (b ?? []).forEach((m, i) => pairs.push([a?.[i], m]));
  zip(saved.stats, p.stats);
  (p.copyStats ?? []).forEach((l, i) => zip(saved.copyStats?.[i], l));
  zip(saved.stack?.stats, p.stack?.stats);
  for (const [was, now] of pairs) {
    if (!was || was.value === now.value || was.stat !== now.stat) continue;
    const lines = p.echoes[String(was.value)];
    if (lines?.length) box.append(el('div', { class: 'warn err' }, el('span', {}, `${statLabel(now.stat)}: the code also uses ${was.value} on line ${lines.join(', ')} of ${p.file} (a hook or its message). Change it there too, or the practice will say one number and do another.`)));
    const forms = (v: number, lang: Lang) => {
      const s = String(v), pct = Math.round(v * 10000) / 100;
      const f = lang === 'es' ? [s.replace('.', ','), `${pct} %`, `${pct}%`] : [s, `${pct}%`];
      return [...new Set(f)];
    };
    const stale = LANGS.flatMap(lang => (['effect', 'description'] as const).filter(k => {
      const text = p[lang][k] ?? '';
      return forms(was.value, lang).some(f => new RegExp(`(^|[^\\d.,])${f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\d])`).test(text));
    }).map(k => ({ lang, k })));
    if (stale.length) {
      const fix = el('button', {
        class: 'small', onclick: () => change(() => {
          for (const { lang, k } of stale) {
            let text = p[lang][k] ?? '';
            const a = forms(was.value, lang), b = forms(now.value, lang);
            a.forEach((f, i) => { text = text.replace(new RegExp(`(^|[^\\d.,])${f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\d])`, 'g'), `$1${b[i]}$2`); });
            p[lang][k] = text;
          }
        }),
      }, 'Replace it');
      box.append(el('div', { class: 'warn' }, el('span', {}, `${statLabel(now.stat)} went from ${was.value} to ${now.value}, but ${stale.map(s => `${s.lang.toUpperCase()} ${s.k}`).join(', ')} still say${stale.length === 1 ? 's' : ''} ${was.value}.`), fix));
    }
  }
  return box;
}

function renderChecks() {
  if (!checksBox) return;
  const p = practice();
  if (!p) return;
  const list = problemsOf(p);
  checksBox.replaceChildren(...list.map(t => el('div', { class: 'warn err' }, t)));
  warnBox?.replaceChildren(numberWarnings(p));
}

// ── the balance table ──

function balanceTable(): HTMLElement {
  const ids = visibleIds();
  const statSel = el('select', {}, el('option', { value: '' }, '(every stat)'), ...STAT_NAMES.map(s => el('option', { value: s }, statLabel(s)))) as HTMLSelectElement;
  statSel.value = S.sortStat;
  statSel.addEventListener('change', () => { S.sortStat = statSel.value; remember(); renderCenter(); });
  const valueOf = (p: Practice) => {
    if (!S.sortStat) return undefined;
    const mods = allMods(p).filter(m => m.stat === S.sortStat);
    if (!mods.length) return undefined;
    return computeStats(withSource(mods))[S.sortStat as StatName];
  };
  let rows = ids.map(id => S.cur.get(id)!);
  if (S.sortStat) rows = rows.filter(p => valueOf(p) !== undefined);
  const key: Record<string, (p: Practice) => string | number> = {
    name: p => nameOf(p.id), quality: p => -p.quality, path: p => (p.path ? PATHS.indexOf(p.path) : 99),
    mods: p => -allMods(p).length, hooks: p => -p.hooks.length, value: p => -(valueOf(p) ?? -Infinity),
  };
  const k = key[S.sortBy] ?? key.name;
  rows.sort((a, b) => { const x = k(a), y = k(b); return x < y ? -1 : x > y ? 1 : nameOf(a.id).localeCompare(nameOf(b.id)); });
  const th = (id: string, label: string) => el('th', { class: S.sortBy === id ? 'on' : '', onclick: () => { S.sortBy = id; renderCenter(); } }, label);
  const fmtMod = (m: Mod) => `${statLabel(m.stat)} ${m.layer === 'add' ? (m.value >= 0 ? '+' : '') + m.value : m.layer === 'mul' ? '×' + m.value : '= ' + m.value}`;
  return el('div', {},
    el('div', { class: 'balance-head' },
      el('label', { class: 'inline' }, 'Compare one stat', statSel),
      el('span', { class: 'code-note' }, `${rows.length} practices. Click a column to sort it, a row to open the practice.`),
    ),
    el('table', { class: 'balance' },
      el('tr', {}, el('th'), th('name', 'Practice'), th('path', 'Path'), th('quality', 'Quality'), S.sortStat ? th('value', `${statLabel(S.sortStat as StatName)} with it`) : undefined, th('mods', 'Stat modifiers'), th('hooks', 'Hooks'), el('th', {}, 'Pools')),
      ...rows.map(p => el('tr', { onclick: () => select(p.id) },
        el('td', {}, el('img', { src: iconDataUrl(ITEM_BY_ID.get(p.id)!, 2), alt: '' })),
        el('td', {}, nameOf(p.id), isDirty(p.id) ? ' ●' : '', el('div', { class: 'muted' }, p.id)),
        el('td', {}, p.path ? PATH_LABEL[p.path] : '—'),
        el('td', {}, qualityStars(p.quality)),
        S.sortStat ? el('td', { class: 'num' }, fmtStat(S.sortStat as StatName, valueOf(p)!)) : undefined,
        el('td', {}, allMods(p).map(fmtMod).join(', ') || el('span', { class: 'muted' }, '—')),
        el('td', { class: 'num' }, String(p.hooks.length + (p.onGain ? 1 : 0))),
        el('td', { class: 'muted' }, Object.entries(p.pools).map(([a, b]) => `${a} ${b}`).join(', ')),
      )),
    ),
  );
}

// ── the previews: the game's own markup and stylesheet ──

let gameCss = '';

async function loadGameCss() {
  const html = await fetch('/index.html', { cache: 'no-store' }).then(r => r.text());
  gameCss = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');
  applyPaletteCss(HUD_ICONS);
}

/** One preview: a frame holding the game's stylesheet and one piece of markup, as tall as what it shows. */
function frame(body: string, extra: string): HTMLIFrameElement {
  const f = el('iframe', { title: 'preview' }) as HTMLIFrameElement;
  const vars = document.documentElement.style.cssText.replace(/"/g, '&quot;');
  f.srcdoc = `<!doctype html><html style="${vars}"><head><meta charset="utf-8"><base href="${location.origin}/"><style>${gameCss}</style>` +
    `<style>html,body{margin:0!important;height:auto!important;overflow:hidden!important;background:transparent!important;cursor:default!important}body{padding:10px}${extra}</style></head><body>${body}</body></html>`;
  f.addEventListener('load', () => {
    const fit = () => { const d = f.contentDocument; if (d) f.style.height = `${Math.ceil(d.documentElement.scrollHeight)}px`; };
    fit();
    setTimeout(fit, 60);
  });
  return f;
}

const BANNER_CSS = '#banner{position:relative!important;left:auto!important;top:auto!important;transform:none!important;opacity:1!important;animation:none!important;max-width:640px!important;pointer-events:auto}' +
  '#banner[data-practice="true"] .ribbon{max-height:none!important;overflow:visible!important}';
const INVENTORY_CSS = '#overlay{position:relative!important;inset:auto!important;display:block!important;padding:0!important;background:none!important;overflow:visible!important}' +
  '#inventory{display:block!important}#inventory .detail{margin-top:0!important}';

function renderPreviews() {
  const box = $('#previews');
  if (S.view === 'table') { box.replaceChildren(); return; }
  const p = practice();
  if (!p || !gameCss) { box.replaceChildren(); return; }
  const def = previewDef(p);
  const langs = S.previewLang === 'both' ? LANGS : [S.previewLang];
  const was = locale();
  const kids: HTMLElement[] = [];
  const hex = '#' + def.color.toString(16).padStart(6, '0');
  try {
    for (const lang of langs) {
      setLocale(lang);
      const w = words(p, lang);
      const banner = practiceBannerHtml(def, w, changesOf(def), [], S.device);
      kids.push(el('h3', {}, el('span', {}, `The card when it is taken · ${lang.toUpperCase()}`)));
      kids.push(frame(`<div id="banner" class="show" data-practice="true" style="--c:${hex}">${banner}</div>`, BANNER_CSS));
    }
    for (const lang of langs) {
      setLocale(lang);
      const w = words(p, lang);
      const detail = practiceDetailHtml(def, w, { quote: w.quote, lesson: w.lesson }, def.stack ? [Math.min(2, def.stack.max)] : []);
      kids.push(el('h3', {}, el('span', {}, `Pause menu · inventory · ${lang.toUpperCase()}`)));
      kids.push(frame(`<div id="overlay" data-tab="items"><div id="inventory"><div class="card">${detail}</div></div></div>`, INVENTORY_CSS));
    }
  } finally {
    setLocale(was);
  }
  box.replaceChildren(...kids);
}

function renderAll() {
  renderTop(); renderList(); renderCenter(); renderPreviews();
}

// ── translation (the server's Gemini call, shared with the book) ──

async function requestTranslation(from: Lang, to: Lang, items: { key: string; text: string; field: string }[]): Promise<Map<string, string>> {
  const res = await fetch('/__book/translate', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ from, to, context: 'practice', items: items.map(i => ({ ...i, layout: 'practice' })) }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `translation failed (${res.status})`);
  return new Map((body.items as { key: string; text: string }[]).map(i => [i.key, i.text]));
}

async function translateFields(id: string, fields: (keyof Omit<Words, 'messages'>)[], from: Lang, to: Lang, messages: string[] = []) {
  const p = S.cur.get(id)!;
  const items = [
    ...fields.filter(f => (p[from][f] ?? '').trim()).map(f => ({ key: `f:${f}`, text: p[from][f]!, field: f })),
    ...messages.filter(k => (p[from].messages[k] ?? '').trim()).map(k => ({ key: `m:${k}`, text: p[from].messages[k], field: 'message' })),
  ];
  if (!items.length) { toast('The source is empty.'); return; }
  const t = toast(`Translating ${items.length} text${items.length > 1 ? 's' : ''}…`, false, 0);
  try {
    const out = await requestTranslation(from, to, items);
    change(() => {
      for (const it of items) {
        const v = out.get(it.key);
        if (!v) continue;
        if (it.key.startsWith('f:')) p[to][it.key.slice(2) as keyof Omit<Words, 'messages'>] = v;
        else p[to].messages[it.key.slice(2)] = v;
      }
    });
    toast('Translated. Read it: a machine translation is a draft (Ctrl+Alt+Z undoes it).');
  } catch (e) {
    toast(String((e as Error).message), true);
    if (/key/i.test(String(e))) void openSettings();
  } finally { t.remove(); }
}

function translatePractice(id: string, from: Lang, to: Lang) {
  const p = S.cur.get(id)!;
  return translateFields(id, WORD_FIELDS.map(f => f.key), from, to, Object.keys(p[from].messages));
}

// ── loading and saving ──

async function load(keepSel = true) {
  const res = await fetch('/__practices/data', { cache: 'no-store' });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error ?? `cannot read the practices (${res.status})`);
  setData(body.items as Practice[]);
  if (!keepSel || !S.cur.has(S.sel)) S.sel = visibleIds()[0] ?? '';
  S.undo = []; S.redo = [];
  renderAll();
}

function setData(items: Practice[]) {
  const known = items.filter(p => ITEM_BY_ID.has(p.id));
  S.orphans = items.filter(p => !ITEM_BY_ID.has(p.id)).map(p => p.id);
  for (const p of known) { p.en.messages ??= {}; p.es.messages ??= {}; }
  S.saved = new Map(known.map(p => [p.id, clone(p)]));
  S.cur = new Map(known.map(p => [p.id, clone(p)]));
  S.diskSig = JSON.stringify(known);
  const missing = ITEMS.filter(d => !S.cur.has(d.id)).map(d => d.id);
  if (missing.length) toast(`In the catalogue but not in a file of their own, not editable here: ${missing.join(', ')}`);
}

/** What changed in one practice, as the server takes it: only the fields that moved. */
function changeOf(id: string) {
  const a = S.saved.get(id)!, b = S.cur.get(id)!;
  const out: Record<string, unknown> = { id };
  for (const lang of LANGS) {
    const w: Record<string, unknown> = {};
    for (const f of WORD_FIELDS) if ((a[lang][f.key] ?? '') !== (b[lang][f.key] ?? '')) w[f.key] = b[lang][f.key] ?? '';
    const msgs: Record<string, string> = {};
    for (const [k, v] of Object.entries(b[lang].messages)) if (a[lang].messages[k] !== v) msgs[k] = v;
    if (Object.keys(msgs).length) w.messages = msgs;
    if (Object.keys(w).length) out[lang] = w;
  }
  if (a.path !== b.path) out.path = b.path;
  if (bodiesChanged(a, b)) out.bodies = bodiesOf(b);
  if (JSON.stringify(a.stats) !== JSON.stringify(b.stats)) out.stats = b.stats;
  if (JSON.stringify(a.copyStats) !== JSON.stringify(b.copyStats)) out.copyStats = b.copyStats;
  if (JSON.stringify(a.stack) !== JSON.stringify(b.stack)) out.stack = b.stack;
  return out;
}

async function save(): Promise<boolean> {
  if (S.saving) return false;
  const ids = dirtyIds();
  if (!ids.length) { toast('Nothing to save.'); return true; }
  const bad = ids.filter(id => problemsOf(S.cur.get(id)!).length);
  if (bad.length && !confirm(`${bad.map(nameOf).join(', ')} still ${bad.length === 1 ? 'has' : 'have'} problems (the tests will fail on them). Save anyway?`)) return false;
  S.saving = true;
  try {
    const res = await fetch('/__practices/data', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ changes: ids.map(changeOf) }) });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error ?? `save failed (${res.status})`);
    const sel = S.sel;
    const keepUndo = S.undo;
    setData(body.items as Practice[]);
    S.sel = sel; S.undo = keepUndo; S.redo = [];
    renderAll();
    toast(`Saved ${body.written.length} file${body.written.length === 1 ? '' : 's'}: ${body.written.join(', ')}`);
    return true;
  } catch (e) {
    toast(String((e as Error).message), true);
    return false;
  } finally { S.saving = false; }
}

async function checkDisk() {
  const res = await fetch('/__practices/data', { cache: 'no-store' }).catch(() => undefined);
  if (!res?.ok) return;
  const items = ((await res.json()).items as Practice[]).filter(p => ITEM_BY_ID.has(p.id));
  for (const p of items) { p.en.messages ??= {}; p.es.messages ??= {}; }
  if (JSON.stringify(items) === S.diskSig) return;
  if (!anyDirty()) { setData(items); renderAll(); toast('The practices changed on disk: reloaded.'); return; }
  const b = $('#banner-msg');
  b.replaceChildren(el('span', {}, 'The practices changed on disk while you have unsaved changes.'),
    el('button', { onclick: () => { b.hidden = true; setData(items); renderAll(); } }, 'Load the files (lose my changes)'),
    el('button', { onclick: () => { b.hidden = true; S.diskSig = JSON.stringify(items); } }, 'Keep mine'));
  b.hidden = false;
}

function reloadFromDisk() {
  if (anyDirty() && !confirm('Discard the unsaved changes and load the files from disk?')) return;
  void load();
}

// ── publishing (publish.mjs, the same flow as the book) ──

interface PrStatus { number: number; url: string; state: string; title: string; mergeable: string; checks: { passing: number; failing: number; pending: number; failed: string[] } }

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { cache: 'no-store', ...init, headers: { 'content-type': 'application/json' } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `${path} failed (${res.status})`);
  return body as T;
}

/** What the saved practices change against the checkout's last commit, practice by practice, for the PR. */
async function headSummary(): Promise<{ ids: string[]; names: string[]; numbers: boolean; classification: boolean; details: string[] }> {
  const head = await api<{ items: Practice[] }>('/__practices/data?at=HEAD');
  const before = new Map(head.items.map(p => [p.id, p]));
  const ids: string[] = [], details: string[] = [];
  let numbers = false, classified = false;
  for (const p of S.saved.values()) {
    const a = before.get(p.id);
    if (!a) continue;
    const words: string[] = [];
    for (const lang of LANGS) for (const f of WORD_FIELDS) if ((a[lang][f.key] ?? '') !== (p[lang][f.key] ?? '')) words.push(`${f.key} (${lang})`);
    for (const lang of LANGS) for (const k of Object.keys(p[lang].messages)) if (a[lang].messages[k] !== p[lang].messages[k]) words.push(`message ${k} (${lang})`);
    const nums: string[] = [];
    const cmp = (x: Mod[] | null | undefined, y: Mod[] | null | undefined, label: string) => {
      if (JSON.stringify(x) === JSON.stringify(y)) return;
      nums.push(`${label}: ${(x ?? []).map(m => `${m.stat} ${m.layer} ${m.value}`).join(', ') || 'none'} → ${(y ?? []).map(m => `${m.stat} ${m.layer} ${m.value}`).join(', ') || 'none'}`);
    };
    cmp(a.stats, p.stats, 'stats');
    (p.copyStats ?? []).forEach((l, i) => cmp(a.copyStats?.[i], l, `copy ${i + 1}`));
    cmp(a.stack?.stats, p.stack?.stats, 'stack');
    if (a.stack && p.stack && a.stack.max !== p.stack.max) nums.push(`stack max: ${a.stack.max} → ${p.stack.max}`);
    const classification: string[] = [];
    if (a.path !== p.path) classification.push(`path: ${a.path} → ${p.path}`);
    if (bodiesChanged(a, p)) classification.push(`bodies: ${bodiesOf(a).join(', ') || 'none'} → ${bodiesOf(p).join(', ') || 'none'}`);
    if (!words.length && !nums.length && !classification.length) continue;
    if (classification.length) classified = true;
    if (nums.length) numbers = true;
    ids.push(p.id);
    details.push(`**${p.en.name}** (\`${p.id}\`): ${[...nums, ...classification, words.length ? `texts: ${words.join(', ')}` : ''].filter(Boolean).join('; ')}`);
  }
  return { ids, names: ids.map(nameOf), numbers, classification: classified, details };
}

async function openPublish() {
  if (anyDirty()) {
    if (!confirm('Publishing sends the saved practices. Save your changes first?')) return;
    if (!(await save())) return;
  }
  const body = el('div', {}, el('div', { class: 'muted' }, 'Reading what changed…'));
  openDialog('Publish the practices', [body], [{ label: 'Close' }]);
  let status: { branch: string; changed: boolean; files: string[]; lastPr: { number: number } | null };
  let summary: Awaited<ReturnType<typeof headSummary>>;
  try { [status, summary] = await Promise.all([api<typeof status>('/__practices/publish'), headSummary()]); }
  catch (e) { body.replaceChildren(el('div', { style: 'color:var(--red)' }, String((e as Error).message))); return; }
  const list = summary.names.length > 4 ? `${summary.names.slice(0, 4).join(', ')} and ${summary.names.length - 4} more` : summary.names.join(', ');
  const line = el('input', { type: 'text', size: 64, value: summary.numbers ? `Practices rebalanced: ${list}.` : summary.classification ? `Practice classifications updated: ${list}.` : `Practice texts improved: ${list}.` }) as HTMLInputElement;
  const message = el('input', { type: 'text', size: 48, placeholder: summary.numbers ? 'Commit subject (optional): Rebalance practices' : summary.classification ? 'Commit subject (optional): Update practice classifications' : 'Commit subject (optional): Improve practice texts' }) as HTMLInputElement;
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
    const auto = el('button', { disabled: pr.state !== 'OPEN' || ready || c.failing > 0, title: 'GitHub merges it by itself once CI passes (the repository must allow auto-merge)' }, 'Merge when CI passes') as HTMLButtonElement;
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
    const state = pr.state === 'MERGED' ? 'merged into develop ✓' : pr.state === 'CLOSED' ? 'closed' : c.failing ? `CI failed: ${c.failed.join(', ')}` : c.pending ? `CI running (${c.passing} passed, ${c.pending} running)` : pr.mergeable === 'CONFLICTING' ? 'has conflicts with develop' : 'CI passed, ready to merge';
    prBox.replaceChildren(
      el('div', { class: 'row' }, el('label', {}, 'Pull request'), el('a', { href: pr.url, target: '_blank', style: 'color:var(--accent)' }, `#${pr.number} ${pr.title}`)),
      el('div', { class: 'row' }, el('label', {}, 'State'), el('span', { style: c.failing ? 'color:var(--red)' : pr.state === 'MERGED' ? 'color:var(--green)' : '' }, state)),
      el('div', { class: 'row' }, el('label', {}), el('button', { onclick: () => void showPr(pr.number) }, 'Refresh'), merge, auto),
      pr.state === 'MERGED' ? el('div', { class: 'muted' }, 'Develop has it now. This checkout still shows the change as uncommitted edits with the same content: pull develop here when you can.') : el('span'),
    );
  };

  openBtn.addEventListener('click', async () => {
    openBtn.disabled = true;
    openBtn.textContent = 'Publishing… (typecheck and every test: a few minutes)';
    try {
      const out = await api<{ url: string; number: number }>('/__practices/publish', { method: 'POST', body: JSON.stringify({ message: message.value, changelog: line.value, summary }) });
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
    el('div', { class: 'muted', style: 'max-width:680px' }, `A new branch from the latest develop gets the saved practices’ changes (against this checkout’s last commit, on ${status.branch}) and the changelog line below, then the typecheck and every test run there (tests pin the numbers of some practices). Then it is pushed and opened as a pull request into develop. Nothing is committed in this checkout.`),
    el('div', { class: 'row' }, el('label', {}, 'Changes'), el('span', {}, status.changed ? `${summary.ids.length} practice${summary.ids.length === 1 ? '' : 's'} in ${status.files.length} file${status.files.length === 1 ? '' : 's'}` : 'none: the saved practices are the same as this checkout’s last commit')),
    summary.details.length ? el('div', { class: 'muted', style: 'max-height:120px;overflow:auto;max-width:680px' }, ...summary.details.map(d => el('div', {}, d.replace(/\*\*|`/g, '')))) : el('span'),
    el('div', { class: 'row' }, el('label', {}, 'Changelog'), line),
    el('div', { class: 'row' }, el('label', {}, 'Message'), message),
    el('div', { class: 'row' }, el('label', {}), openBtn),
    prBox,
  );
  if (status.lastPr) void showPr(status.lastPr.number);
}

// ── settings (shared with the book) ──

async function openSettings() {
  const s = await api<{ hasKey: boolean; fromEnv: boolean; model: string; defaultModel: string; file: string }>('/__book/settings');
  const key = el('input', { type: 'password', placeholder: s.hasKey ? (s.fromEnv ? 'set by GEMINI_API_KEY' : 'saved — type to replace') : 'paste your Gemini API key', size: 44 }) as HTMLInputElement;
  const model = el('input', { type: 'text', value: s.model, size: 30 }) as HTMLInputElement;
  const post = (b: Record<string, string>) => api('/__book/settings', { method: 'POST', body: JSON.stringify(b) });
  const dlg = openDialog('Settings', [
    el('div', { class: 'row' }, el('label', {}, 'Gemini API key'), key),
    el('div', { class: 'row' }, el('label', {}, 'Model'), model, el('button', { class: 'small', onclick: () => { model.value = s.defaultModel; } }, 'default')),
    el('div', { class: 'muted' }, `The key is kept on this computer only, in ${s.file}, never in the repository.`),
  ], [
    { label: 'Cancel' },
    { label: 'Save', primary: true, run: async () => { const b: Record<string, string> = { model: model.value }; if (key.value.trim()) b.geminiKey = key.value.trim(); await post(b); dlg.close(); toast('Settings saved.'); } },
  ]);
}

// ── dialogs, toasts ──

interface DialogButton { label: string; primary?: boolean; run?: () => void | Promise<void> }
function openDialog(title: string, body: HTMLElement[], buttons: DialogButton[]): HTMLDialogElement {
  const dlg = $<HTMLDialogElement>('#dialog');
  dlg.replaceChildren(el('h3', {}, title), ...body, el('div', { class: 'buttons' }, ...buttons.map(b => el('button', {
    class: b.primary ? 'primary' : '', onclick: () => { if (b.run) void b.run(); else dlg.close(); },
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

function showProblems() {
  const rows = [...S.cur.values()].map(p => ({ p, list: problemsOf(p) })).filter(r => r.list.length);
  openDialog(rows.length ? `${rows.length} practice${rows.length === 1 ? '' : 's'} to look at` : 'Every practice is valid', [
    el('div', { class: 'list' }, ...rows.flatMap(r => r.list.map(t => el('div', { onclick: () => { $<HTMLDialogElement>('#dialog').close(); select(r.p.id); } }, `${nameOf(r.p.id)}: ${t}`)))),
  ], [{ label: 'Close', primary: true }]);
}

// ── wiring ──

function remember() {
  try { localStorage.setItem('practices-editor.view', JSON.stringify({ sel: S.sel, previewLang: S.previewLang, device: S.device, sortStat: S.sortStat })); } catch { /* not kept */ }
}
function recall() {
  try {
    const v = JSON.parse(localStorage.getItem('practices-editor.view') ?? '{}');
    if (v.sel) S.sel = v.sel;
    if (v.previewLang) S.previewLang = v.previewLang;
    if (v.device) S.device = v.device;
    if (v.sortStat) S.sortStat = v.sortStat;
  } catch { /* nothing kept */ }
  $<HTMLSelectElement>('#device').value = S.device;
}

/** Going to the other mode keeps nothing unsaved by accident. */
function goMode(mode: 'book' | 'practices') {
  if (mode === 'practices') return;
  if (anyDirty() && !confirm('The practices have unsaved changes. Leave without saving them?')) return;
  location.href = './index.html';
}

function wire() {
  document.querySelectorAll<HTMLAnchorElement>('nav.modes a').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    goMode(a.dataset.mode as 'book' | 'practices');
  }));
  document.querySelectorAll<HTMLButtonElement>('#view button').forEach(b => b.addEventListener('click', () => { S.view = b.dataset.v as 'one' | 'table'; renderAll(); }));
  document.querySelectorAll<HTMLButtonElement>('#view-lang button').forEach(b => b.addEventListener('click', () => { S.previewLang = b.dataset.v as Lang | 'both'; remember(); renderTop(); renderPreviews(); }));
  $<HTMLSelectElement>('#device').addEventListener('change', e => { S.device = (e.target as HTMLSelectElement).value as Device; remember(); renderPreviews(); });
  $<HTMLInputElement>('#search').addEventListener('input', e => { S.search = (e.target as HTMLInputElement).value; renderList(); if (S.view === 'table') renderCenter(); });
  $('#undo').addEventListener('click', undo);
  $('#redo').addEventListener('click', redo);
  $('#save').addEventListener('click', () => void save());
  $('#publish').addEventListener('click', () => void openPublish());
  $('#settings-btn').addEventListener('click', () => void openSettings());
  $('#problems-btn').addEventListener('click', showProblems);
  window.addEventListener('keydown', e => {
    const electron = navigator.userAgent.includes('Electron');
    const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && !electron) { e.preventDefault(); void save(); }
    else if (!typing && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !electron) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
    else if (!typing && (e.key === 'ArrowDown' || e.key === 'ArrowUp') && S.view === 'one') {
      const ids = visibleIds(), i = ids.indexOf(S.sel);
      const next = ids[Math.max(0, Math.min(ids.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))];
      if (next) { e.preventDefault(); select(next); }
    }
  });
  window.addEventListener('beforeunload', e => { if (!navigator.userAgent.includes('Electron') && anyDirty()) e.preventDefault(); });
  window.addEventListener('focus', () => void checkDisk());
}

// for the desktop window's menu (main.cjs) and for scripts
(window as unknown as { __editor: unknown }).__editor = {
  save, undo, redo, reloadFromDisk, openSettings, openPublish, goMode,
  dirty: () => anyDirty(),
  step: (d: number) => { const ids = visibleIds(), i = ids.indexOf(S.sel); const n = ids[i + d]; if (n) select(n); },
  translatePage: (from: Lang) => { if (S.sel) void translatePractice(S.sel, from, other(from)); },
  openGallery: () => toast('The gallery is for the book; the previews on the right are the practice’s.'),
  state: () => S,
};

async function start() {
  wire();
  recall();
  await loadGameCss();
  await load();
}

start().catch(e => {
  document.body.replaceChildren(el('pre', { style: 'padding:20px;color:#f88;white-space:pre-wrap' }, `The practices editor could not start:\n${(e as Error).stack ?? e}`));
});

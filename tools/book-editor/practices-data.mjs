// The practices editor's data (tools/book-editor/README.md, "Practices"): every practice read from its own file
// (src/content/items/<id>.ts) and from the two catalogs (src/i18n/locales/en.ts and es.ts), and written back by
// changing only the literals that changed. The files are TypeScript with code in them (hooks), so they are never
// regenerated: the parser (oxc, through rolldown) gives each literal's place, and a save replaces those spans.
//
// What is editable: every text (English in the item file and in the catalog's `teach.<id>.*`, Spanish in es.ts), and
// the numbers of the stat modifiers (`stats`, `copyStats`, `stack`) when they are written as plain literals. Quality and
// pools are read only: they decide what a seed puts on its pedestals (sotano-items rule 19).

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseSync } from 'rolldown/utils';

const ITEMS_DIR = 'src/content/items';
const CATALOG = { en: 'src/i18n/locales/en.ts', es: 'src/i18n/locales/es.ts' };
/** The item fields that hold words, in the order the editor shows them. */
export const ITEMS_PATH = ITEMS_DIR;
export const CATALOG_FILES = CATALOG;
export const TEXT_FIELDS = ['name', 'description', 'effect', 'inspiredBy'];
export const LAYERS = ['add', 'mul', 'final'];
export const PATHS = ['root', 'sacral', 'solar', 'heart', 'throat', 'brow', 'crown'];

const fail = (message, status = 400) => Object.assign(new Error(message), { status });

// ── the parser ──

function parse(file, text) {
  const out = parseSync(file, text, { lang: 'ts' });
  if (out.errors?.length) throw fail(`${file} does not parse: ${out.errors[0].message}`, 500);
  return out.program;
}

/** Unwraps `x as T`, `x satisfies T` and parentheses. */
function bare(node) {
  while (node && ['TSAsExpression', 'TSSatisfiesExpression', 'ParenthesizedExpression', 'TSNonNullExpression'].includes(node.type)) node = node.expression;
  return node;
}

function walk(node, fn) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) { for (const n of node) walk(n, fn); return; }
  if (typeof node.type === 'string' && fn(node) === false) return;
  for (const [k, v] of Object.entries(node)) if (k !== 'parent' && v && typeof v === 'object') walk(v, fn);
}

const keyOf = p => (p.type !== 'Property' || p.computed ? undefined : p.key.type === 'Identifier' ? p.key.name : typeof p.key.value === 'string' ? p.key.value : undefined);

/** The properties of an object literal by key (spreads and computed keys are skipped). */
function props(obj) {
  const m = new Map();
  for (const p of bare(obj)?.properties ?? []) { const k = keyOf(p); if (k !== undefined) m.set(k, p); }
  return m;
}

/** A literal's value and place, or undefined when the node is not a plain string or number. */
function literal(node) {
  node = bare(node);
  if (!node) return undefined;
  if (node.type === 'Literal' && (typeof node.value === 'string' || typeof node.value === 'number')) return { value: node.value, start: node.start, end: node.end };
  if (node.type === 'TemplateLiteral' && node.expressions.length === 0) return { value: node.quasis[0].value.cooked, start: node.start, end: node.end };
  if (node.type === 'UnaryExpression' && node.operator === '-' && bare(node.argument)?.type === 'Literal' && typeof bare(node.argument).value === 'number') {
    return { value: -bare(node.argument).value, start: node.start, end: node.end };
  }
  return undefined;
}

/** `[{ stat, layer, value }, …]` written as literals, with each literal's place; undefined when anything is computed. */
function modList(node) {
  node = bare(node);
  if (node?.type !== 'ArrayExpression') return undefined;
  const out = [];
  for (const el of node.elements) {
    const e = bare(el);
    if (e?.type !== 'ObjectExpression') return undefined;
    const m = props(e);
    const stat = literal(m.get('stat')?.value), layer = literal(m.get('layer')?.value), value = literal(m.get('value')?.value);
    if (!stat || !layer || !value || typeof value.value !== 'number' || m.size !== 3) return undefined;
    out.push({ stat, layer, value });
  }
  return { mods: out, start: node.start, end: node.end };
}

/** The object passed to `defineItem({ … })` in an item file. */
function itemObject(program) {
  let found;
  walk(program, n => {
    if (found) return false;
    if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === 'defineItem' && bare(n.arguments[0])?.type === 'ObjectExpression') { found = bare(n.arguments[0]); return false; }
  });
  return found;
}

function idOf(program, obj) {
  const node = bare(props(obj).get('id')?.value);
  const direct = plain(node);
  if (typeof direct === 'string' || node?.type !== 'Identifier') return direct;
  for (const st of program.body) {
    const decl = st.type === 'ExportNamedDeclaration' ? st.declaration : st;
    if (decl?.type !== 'VariableDeclaration') continue;
    for (const d of decl.declarations) if (d.id.type === 'Identifier' && d.id.name === node.name) return plain(d.init);
  }
  return undefined;
}

/** The top-level `const name = { … }` objects of a file, by name. */
function constObjects(program) {
  const out = new Map();
  for (const st of program.body) {
    const decl = st.type === 'ExportNamedDeclaration' ? st.declaration : st;
    if (decl?.type !== 'VariableDeclaration') continue;
    for (const d of decl.declarations) if (d.id.type === 'Identifier' && bare(d.init)?.type === 'ObjectExpression') out.set(d.id.name, bare(d.init));
  }
  return out;
}

/**
 * The catalog object of en.ts or es.ts (`export const ES: Catalog = { messages: { … }, content }`) and its messages
 * object, which en.ts declares apart (`const messages = { … }`, then `{ messages, … }`).
 */
function catalogObject(program) {
  const consts = constObjects(program);
  for (const obj of consts.values()) {
    const m = props(obj).get('messages');
    if (!m) continue;
    const value = bare(m.value);
    const messages = value.type === 'ObjectExpression' ? value : value.type === 'Identifier' ? consts.get(value.name) : undefined;
    if (messages) return { obj, messages };
  }
  throw fail('the catalog object was not found', 500);
}

// ── reading ──

/** Reads the working files; `readPractices` can be given another reader (the files of a commit). */
export const diskReader = repo => ({
  list: dir => readdirSync(join(repo, dir)),
  read: file => readFileSync(join(repo, file), 'utf8'),
});

function readCatalog(repo, lang, io = diskReader(repo)) {
  const file = CATALOG[lang];
  const text = io.read(file);
  const cat = catalogObject(parse(file, text));
  const top = props(cat.obj);
  const content = top.get('content') ? props(top.get('content').value) : new Map();
  const items = content.get('items') ? props(content.get('items').value) : new Map();
  return { file, text, messages: props(cat.messages), messagesNode: cat.messages, items };
}

function plain(node) {
  const l = literal(node);
  return l ? l.value : undefined;
}

function plainObject(node) {
  const out = {};
  for (const [k, p] of props(node)) { const v = plain(p.value); if (v !== undefined) out[k] = v; }
  return out;
}

/** A stack, written `stackOf(max, [mods])` or `{ max, stats: [mods] }`: its max and its list, each with its place. */
function stackParts(node) {
  node = bare(node);
  if (node?.type === 'CallExpression' && node.callee.type === 'Identifier' && node.callee.name === 'stackOf') {
    return { max: literal(node.arguments[0]), list: modList(node.arguments[1]) };
  }
  const s = props(node);
  return { max: literal(s.get('max')?.value), list: s.get('stats') ? modList(s.get('stats').value) : undefined };
}

const mods = list => list?.mods.map(m => ({ stat: m.stat.value, layer: m.layer.value, value: m.value.value }));

/** Every practice: its words in both languages and its numbers, as plain data for the page. */
export function readPractices(repo, io = diskReader(repo)) {
  const cats = { en: readCatalog(repo, 'en', io), es: readCatalog(repo, 'es', io) };
  const items = [];
  for (const name of io.list(ITEMS_DIR).sort()) {
    if (!name.endsWith('.ts') || name === 'index.ts') continue;
    const file = `${ITEMS_DIR}/${name}`;
    const text = io.read(file);
    const program = parse(file, text);
    const obj = itemObject(program);
    if (!obj) continue;
    const m = props(obj);
    const id = idOf(program, obj);
    if (typeof id !== 'string') continue;
    const en = {}, es = {};
    for (const f of TEXT_FIELDS) { const v = plain(m.get(f)?.value); if (v !== undefined) en[f] = v; }
    en.messages = m.get('messages') ? plainObject(m.get('messages').value) : {};
    const esItem = cats.es.items.get(id) ? props(cats.es.items.get(id).value) : new Map();
    for (const f of TEXT_FIELDS) { const v = plain(esItem.get(f)?.value); if (v !== undefined) es[f] = v; }
    es.messages = esItem.get('messages') ? plainObject(esItem.get('messages').value) : {};
    for (const lang of ['en', 'es']) {
      const t = lang === 'en' ? en : es;
      t.quote = plain(cats[lang].messages.get(`teach.${id}.quote`)?.value);
      t.lesson = plain(cats[lang].messages.get(`teach.${id}.lesson`)?.value);
    }
    const stats = m.get('stats') ? modList(m.get('stats').value) : undefined;
    let copyStats;
    if (m.get('copyStats')) {
      const arr = bare(m.get('copyStats').value);
      const lists = arr?.type === 'ArrayExpression' ? arr.elements.map(modList) : [undefined];
      copyStats = lists.every(Boolean) ? lists.map(mods) : null;
    }
    let stack;
    if (m.get('stack')) {
      const st = stackParts(m.get('stack').value);
      stack = st.max && st.list ? { max: st.max.value, stats: mods(st.list) } : null;
    }
    // a number of the modifiers that the code repeats elsewhere in the file (a hook's message, a formula): changing the
    // modifier alone would leave the other one behind, so the page warns
    const modSpans = [];
    for (const key of ['stats', 'copyStats', 'stack']) if (m.get(key)) modSpans.push([m.get(key).value.start, m.get(key).value.end]);
    const echoes = {};
    walk(['hooks', 'onGain'].map(k => m.get(k)?.value).filter(Boolean), n => {
      const l = n.type === 'Literal' && typeof n.value === 'number' ? n : undefined;
      if (!l || modSpans.some(([a, b]) => l.start >= a && l.end <= b)) return;
      const line = text.slice(0, l.start).split('\n').length;
      (echoes[l.value] ??= []).push(line);
    });
    const hooks = [];
    if (m.get('hooks')) walk(m.get('hooks').value, n => {
      if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === 'hook') {
        const ev = plain(n.arguments[0]);
        const opts = n.arguments[2] ? plainObject(n.arguments[2]) : {};
        hooks.push({ event: ev ?? '?', id: opts.id ?? null });
      }
    });
    items.push({
      id, file, en, es,
      quality: plain(m.get('quality')?.value),
      pools: m.get('pools') ? plainObject(m.get('pools').value) : {},
      tags: bare(m.get('tags')?.value)?.elements?.map(plain).filter(v => typeof v === 'string') ?? [],
      path: (bare(m.get('tags')?.value)?.elements?.map(plain) ?? []).find(t => PATHS.includes(t)) ?? null,
      rarity: plain(m.get('rarity')?.value) ?? null,
      stats: m.get('stats') ? (stats ? mods(stats) : null) : [],
      hasStats: m.has('stats'),
      copyStats: copyStats === undefined ? undefined : copyStats,
      stack: stack === undefined ? undefined : stack,
      hooks,
      echoes,
      onGain: m.has('onGain'),
    });
  }
  return { items };
}

// ── writing ──

export const quote = s => `'${String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r/g, '\\r').replace(/\n/g, '\\n')}'`;
const num = n => {
  if (!Number.isFinite(n)) throw fail(`not a number: ${n}`);
  return String(Number(n.toPrecision(12)));
};
const modText = m => `{ stat: ${quote(m.stat)}, layer: ${quote(m.layer)}, value: ${num(m.value)} }`;

/** The indentation of the line a position is on. */
function indentAt(text, pos) {
  const line = text.lastIndexOf('\n', pos - 1) + 1;
  return /^[ \t]*/.exec(text.slice(line))[0];
}

/** A whole modifier list, written the way the original was (one line, or one modifier a line). */
function listText(text, start, end, list) {
  const was = text.slice(start, end);
  if (!was.includes('\n') || list.length === 0) return `[${list.map(modText).join(', ')}]`;
  const ind = indentAt(text, start);
  return `[\n${list.map(m => `${ind}  ${modText(m)},`).join('\n')}\n${ind}]`;
}

function checkMods(list, where) {
  if (!Array.isArray(list)) throw fail(`${where}: a list of modifiers is expected`);
  for (const m of list) {
    if (typeof m?.stat !== 'string' || !/^[a-zA-Z]+$/.test(m.stat)) throw fail(`${where}: a stat name is expected`);
    if (!LAYERS.includes(m.layer)) throw fail(`${where}: the layer must be add, mul or final`);
    if (typeof m.value !== 'number' || !Number.isFinite(m.value)) throw fail(`${where}: the value must be a number`);
  }
}

/** The edits a list of modifiers needs: literal by literal when only values changed, the whole list otherwise. */
function modEdits(text, parsed, want, where) {
  checkMods(want, where);
  if (!parsed) throw fail(`${where} is not written as plain literals: change it in the code`);
  const edits = [];
  if (parsed.mods.length === want.length) {
    parsed.mods.forEach((m, i) => {
      const w = want[i];
      if (m.stat.value !== w.stat) edits.push({ start: m.stat.start, end: m.stat.end, text: quote(w.stat) });
      if (m.layer.value !== w.layer) edits.push({ start: m.layer.start, end: m.layer.end, text: quote(w.layer) });
      if (m.value.value !== w.value) edits.push({ start: m.value.start, end: m.value.end, text: num(w.value) });
    });
  } else {
    edits.push({ start: parsed.start, end: parsed.end, text: listText(text, parsed.start, parsed.end, want) });
  }
  return edits;
}

function stringEdit(node, value, where) {
  if (typeof value !== 'string') throw fail(`${where}: text expected`);
  const l = literal(node);
  if (!l || typeof l.value !== 'string') throw fail(`${where} is not a plain string: change it in the code`);
  return l.value === value ? [] : [{ start: l.start, end: l.end, text: quote(value) }];
}

/** A new `key: 'value'` property at the end of an object literal, on its own line like its siblings. */
function insertProp(text, obj, key, value) {
  const last = obj.properties.at(-1);
  const safeKey = /^[A-Za-z_$][\w$]*$/.test(key) ? key : quote(key);
  if (!last) return { start: obj.start + 1, end: obj.start + 1, text: ` ${safeKey}: ${quote(value)} ` };
  const ind = indentAt(text, last.start);
  const after = text.slice(last.end).match(/^\s*,/) ? last.end + text.slice(last.end).indexOf(',') + 1 : last.end;
  const comma = after === last.end ? ',' : '';
  const multiline = text.slice(obj.start, obj.end).includes('\n');
  return { start: after, end: after, text: multiline ? `${comma}\n${ind}${safeKey}: ${quote(value)},` : `${comma} ${safeKey}: ${quote(value)}` };
}

function apply(text, edits) {
  const sorted = [...edits].sort((a, b) => b.start - a.start);
  for (let i = 1; i < sorted.length; i++) if (sorted[i].end > sorted[i - 1].start) throw fail('two changes overlap in one file', 500);
  let out = text;
  for (const e of sorted) out = out.slice(0, e.start) + e.text + out.slice(e.end);
  return out;
}

function pathEdits(m, path, where) {
  if (!PATHS.includes(path)) throw fail(`${where}: the path must be one of ${PATHS.join(', ')}`);
  const arr = bare(m.get('tags')?.value);
  if (arr?.type !== 'ArrayExpression') throw fail(`${where} has no tags list: add one in the code first`);
  const on = arr.elements.map(literal).filter(l => l && PATHS.includes(l.value));
  if (on.length > 1) throw fail(`${where} is on more than one path: fix it in the code`);
  if (on.length === 1) return on[0].value === path ? [] : [{ start: on[0].start, end: on[0].end, text: quote(path) }];
  const first = arr.elements[0];
  return first ? [{ start: first.start, end: first.start, text: `${quote(path)}, ` }] : [{ start: arr.start + 1, end: arr.start + 1, text: quote(path) }];
}

/**
 * Writes the changes the page sends: `[{ id, en: { name, …, quote, lesson, messages }, es: { … }, stats, copyStats, stack }]`,
 * every part optional. Each file is read again first, so the spans are those of the file on disk. Returns the files
 * written. A field the code computes, or an item that does not exist, throws without writing anything.
 */
export function savePractices(repo, changes) {
  if (!Array.isArray(changes)) throw fail('a list of changes is expected');
  const texts = new Map();
  const edits = new Map();
  const read = file => { if (!texts.has(file)) texts.set(file, readFileSync(join(repo, file), 'utf8')); return texts.get(file); };
  const add = (file, list) => { if (list.length) edits.set(file, [...(edits.get(file) ?? []), ...list]); };
  const cats = { en: readCatalog(repo, 'en'), es: readCatalog(repo, 'es') };
  for (const lang of ['en', 'es']) texts.set(cats[lang].file, cats[lang].text);
  const files = new Map(readdirSync(join(repo, ITEMS_DIR)).filter(n => n.endsWith('.ts') && n !== 'index.ts').map(n => {
    const file = `${ITEMS_DIR}/${n}`;
    const text = read(file);
    const program = parse(file, text);
    const obj = itemObject(program);
    const id = obj ? idOf(program, obj) : undefined;
    return [id, { file, obj }];
  }).filter(([id]) => typeof id === 'string'));

  for (const c of changes) {
    const it = files.get(c?.id);
    if (!it) throw fail(`no practice "${c?.id}"`);
    const { file, obj } = it;
    const text = read(file);
    const m = props(obj);
    const where = `${c.id}`;
    // English words, in the item file
    for (const f of TEXT_FIELDS) {
      if (c.en?.[f] === undefined) continue;
      if (m.get(f)) add(file, stringEdit(m.get(f).value, c.en[f], `${where} ${f}`));
      else if (c.en[f] !== '') add(file, [insertProp(text, obj, f, c.en[f])]);
    }
    if (c.en?.messages) {
      const msgs = m.get('messages') ? props(m.get('messages').value) : new Map();
      for (const [k, v] of Object.entries(c.en.messages)) {
        if (!msgs.get(k)) throw fail(`${where}: the English message "${k}" is not in the file`);
        add(file, stringEdit(msgs.get(k).value, v, `${where} message ${k}`));
      }
    }
    // the teaching, in both catalogs
    for (const lang of ['en', 'es']) {
      for (const part of ['quote', 'lesson']) {
        const v = c[lang]?.[part];
        if (v === undefined) continue;
        const key = `teach.${c.id}.${part}`;
        const p = cats[lang].messages.get(key);
        if (p) add(cats[lang].file, stringEdit(p.value, v, `${lang} ${key}`));
        else add(cats[lang].file, [insertProp(cats[lang].text, cats[lang].messagesNode, key, v)]);
      }
    }
    // Spanish words, in es.ts
    const esEntry = cats.es.items.get(c.id);
    const esProps = esEntry ? props(esEntry.value) : undefined;
    for (const f of TEXT_FIELDS) {
      const v = c.es?.[f];
      if (v === undefined) continue;
      if (!esEntry) throw fail(`${where}: es.ts has no entry for this practice; add it by hand first`);
      if (esProps.get(f)) add(cats.es.file, stringEdit(esProps.get(f).value, v, `es ${where} ${f}`));
      else if (v !== '') add(cats.es.file, [insertProp(cats.es.text, bare(esEntry.value), f, v)]);
    }
    if (c.es?.messages) {
      const msgs = esProps?.get('messages') ? props(esProps.get('messages').value) : new Map();
      for (const [k, v] of Object.entries(c.es.messages)) {
        if (!msgs.get(k)) throw fail(`${where}: the Spanish message "${k}" is not in es.ts`);
        add(cats.es.file, stringEdit(msgs.get(k).value, v, `es ${where} message ${k}`));
      }
    }
    // the numbers
    if (c.stats !== undefined) {
      if (!m.get('stats')) throw fail(`${where} has no stats list: add one in the code first`);
      add(file, modEdits(text, modList(m.get('stats').value), c.stats, `${where} stats`));
    }
    if (c.copyStats !== undefined) {
      const arr = bare(m.get('copyStats')?.value);
      if (arr?.type !== 'ArrayExpression' || !Array.isArray(c.copyStats) || arr.elements.length !== c.copyStats.length) throw fail(`${where}: copyStats can change its values here, not its copies`);
      arr.elements.forEach((el, i) => add(file, modEdits(text, modList(el), c.copyStats[i], `${where} copy ${i + 1}`)));
    }
    if (c.bodies !== undefined) {
      const valid = ['body', 'mind', 'emotion', 'will'];
      if (!Array.isArray(c.bodies) || c.bodies.some(b => !valid.includes(b)) || new Set(c.bodies).size !== c.bodies.length) throw fail(`${where}: invalid bodies`);
      if (c.path !== undefined && !PATHS.includes(c.path)) throw fail(`${where}: invalid path`);
      const arr = bare(m.get('tags')?.value);
      if (arr?.type !== 'ArrayExpression') throw fail(`${where}: missing tags`);
      const tags = arr.elements.map(plain);
      if (tags.some(t => typeof t !== 'string')) throw fail(`${where}: computed tags cannot be edited`);
      const kept = tags.filter(t => !valid.includes(t) && (c.path === undefined || !PATHS.includes(t)));
      if (c.path !== undefined) kept.unshift(c.path);
      kept.push(...c.bodies);
      add(file, [{ start: arr.start, end: arr.end, text: `[${kept.map(quote).join(', ')}]` }]);
    } else if (c.path !== undefined) add(file, pathEdits(m, c.path, where));
    if (c.stack !== undefined) {
      if (!m.get('stack')) throw fail(`${where} does not stack`);
      const { max, list } = stackParts(m.get('stack').value);
      if (!max || !Number.isInteger(c.stack.max) || c.stack.max < 1) throw fail(`${where}: the stack's max must be a whole number of at least 1`);
      if (max.value !== c.stack.max) add(file, [{ start: max.start, end: max.end, text: num(c.stack.max) }]);
      add(file, modEdits(text, list, c.stack.stats, `${where} stack`));
    }
  }
  const written = [];
  for (const [file, list] of edits) {
    const out = apply(read(file), list);
    parse(file, out); // never write a file that no longer parses
    if (out !== read(file)) { writeFileSync(join(repo, file), out); written.push(file); }
  }
  return { written };
}

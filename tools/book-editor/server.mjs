// The book editor's local server: the project's own Vite dev server (so the editor page imports the game's real
// panel renderer and validator from src/), plus a small API under /__book/ that reads and writes the two book files
// asks Gemini for a translation, and publishes the book as a pull request into develop (publish.mjs). It listens on 127.0.0.1 only. Started by main.cjs (the desktop window) or alone
// with `node tools/book-editor/server.mjs` (then open the printed address in a browser).

import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mergePr, prStatus, practicesAtHead, practicesPublishStatus, publishBook, publishPractices, publishStatus } from './publish.mjs';
import { CATALOG_FILES, ITEMS_PATH, readPractices, savePractices } from './practices-data.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..', '..');
const BOOK_DIR = join(REPO, 'src', 'content', 'book');
const LANGS = ['en', 'es'];
const bookFile = lang => join(BOOK_DIR, `book.${lang}.json`);
const EDITOR_PATH = '/tools/book-editor/index.html';

/** A small default: fast and cheap, enough for short panel texts. Any Gemini model id can be set in the settings. */
export const DEFAULT_MODEL = 'gemini-3.5-flash-lite';

function defaultSettingsDir() {
  const base = process.env.APPDATA || join(homedir(), '.config');
  return join(base, 'roots-book-editor');
}

// ── settings (the Gemini key lives on this computer, outside the repository, never sent to the page) ──

function settingsStore(dir) {
  const file = join(dir, 'settings.json');
  const read = () => {
    try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return {}; }
  };
  const write = s => {
    mkdirSync(dir, { recursive: true });
    writeFileSync(file, JSON.stringify(s, null, 2));
  };
  return { file, read, write };
}

// ── the book files ──

function readFiles() {
  const out = {};
  for (const lang of LANGS) {
    const path = bookFile(lang);
    const text = readFileSync(path, 'utf8');
    out[lang] = { text, eol: text.includes('\r\n') ? '\r\n' : '\n', mtime: statSync(path).mtimeMs };
  }
  return out;
}

/** Writes both files or neither: each is parsed first, then written to a temporary file and renamed into place. */
function writeFiles(files) {
  for (const lang of LANGS) {
    if (typeof files?.[lang] !== 'string') throw new Error(`missing the ${lang} file`);
    const parsed = JSON.parse(files[lang]);
    if (parsed.language !== lang) throw new Error(`book.${lang}.json must have language "${lang}"`);
  }
  for (const lang of LANGS) writeFileSync(bookFile(lang) + '.tmp', files[lang]);
  for (const lang of LANGS) renameSync(bookFile(lang) + '.tmp', bookFile(lang));
  const out = {};
  for (const lang of LANGS) out[lang] = { mtime: statSync(bookFile(lang)).mtimeMs };
  return out;
}

// ── translation ──

const LANG_NAME = { en: 'English', es: 'Spanish (Spain)' };

function translationPrompt(from, to, items, context) {
  return [
    context === 'practice'
      ? `You translate the texts of a practice in "The Roots", a gentle video game about going down into the basement of one's own mind. A practice is an item the player picks up: a real technique, book or tradition for growing. Its texts are its name, its meaning, its effect in the game (with exact numbers), its credit, a short teaching and how to live it, and short messages the game shows.`
      : `You translate the wall panels of "The Roots", a gentle video game about going down into the basement of one's own mind.`,
    ...(context === 'practice' ? [
      `- Numbers are written the way ${LANG_NAME[to]} writes them${to === 'es' ? ' (a decimal comma: 1,5; a space before %: 20 %)' : ' (a decimal point: 1.5; no space before %: 20%)'}. Never change a number's value.`,
      "- Names of the game's stats keep the game's own words; a credit keeps the author and the original title of a work.",
    ] : []),
    `Translate every item from ${LANG_NAME[from]} into ${LANG_NAME[to]}.`,
    'Rules:',
    '- Write as a native writer of the target language would, for a child and an adult at once: short, warm, concrete. Never word for word.',
    '- Keep every fact and every number exactly.',
    '- Keep every {placeholder} exactly as written, braces included, untranslated (for example {cast} or {place}).',
    '- Stay within the character budget of each item ("budget"), counting a placeholder as about 37 characters. Shorter is fine.',
    '- Intentions are "good" and "bad" ("buenas" and "malas"), never "positive" and "negative".',
    '- A bomb is a bomb ("bomba"), never anything else.',
    '- No markup, no < or >, no leading, trailing or double spaces, no quotation marks around the whole text.',
    '- Titles stay short; proper names and the titles of books stay as they are.',
    '- If the source is a placeholder such as "PENDING — to be reviewed.", translate it literally.',
    'Reply with JSON only: a list of {"key": ..., "text": ...}, one per item, same keys.',
    '',
    'Items:',
    JSON.stringify(items.map(i => ({ key: i.key, field: i.field, layout: i.layout, budget: i.budget, text: i.text }))),
  ].join('\n');
}

async function translate(settings, { from, to, items, context }) {
  const key = settings.geminiKey || process.env.GEMINI_API_KEY;
  if (!key) throw Object.assign(new Error('No Gemini API key. Set one in Settings.'), { status: 400 });
  if (!LANGS.includes(from) || !LANGS.includes(to) || from === to) throw Object.assign(new Error('bad languages'), { status: 400 });
  if (!Array.isArray(items) || items.length === 0) return { items: [] };
  const model = settings.model || DEFAULT_MODEL;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: translationPrompt(from, to, items, context) }] }],
      generationConfig: {
        temperature: 0.3,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'ARRAY',
          items: { type: 'OBJECT', properties: { key: { type: 'STRING' }, text: { type: 'STRING' } }, required: ['key', 'text'] },
        },
      },
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = body?.error?.message || `Gemini answered ${res.status}`;
    throw Object.assign(new Error(message), { status: 502 });
  }
  const text = body?.candidates?.[0]?.content?.parts?.map(p => p.text ?? '').join('') ?? '';
  let list;
  try { list = JSON.parse(text); } catch { throw Object.assign(new Error('Gemini did not answer with JSON'), { status: 502 }); }
  const clean = s => String(s).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();
  return { model, items: (Array.isArray(list) ? list : []).filter(i => i && typeof i.key === 'string').map(i => ({ key: i.key, text: clean(i.text) })) };
}

// ── the API, as a Vite plugin ──

function readBody(req) {
  return new Promise((ok, fail) => {
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => {
      try { ok(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); } catch (e) { fail(e); }
    });
    req.on('error', fail);
  });
}

function send(res, status, value) {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(value));
}

function bookApi(store) {
  return {
    name: 'book-editor-api',
    // The editor reads the files through the API: a save must never reload the page it came from.
    handleHotUpdate(ctx) {
      // the same for the practices' files (item files and the catalogs): the page keeps its own copy of their words
      const f = ctx.file.replace(/\\/g, '/');
      if (f.includes('/src/content/book/book.') || f.includes('/src/content/items/') || /\/src\/i18n\/locales\/(en|es)\.ts$/.test(f)) return [];
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://local');
        if (url.pathname === '/') { res.statusCode = 302; res.setHeader('location', EDITOR_PATH); res.end(); return; }
        if (!url.pathname.startsWith('/__book/') && !url.pathname.startsWith('/__practices/')) return next();
        try {
          if (url.pathname === '/__book/files' && req.method === 'GET') return send(res, 200, readFiles());
          if (url.pathname === '/__book/files' && req.method === 'POST') return send(res, 200, writeFiles(await readBody(req)));
          if (url.pathname === '/__book/settings' && req.method === 'GET') {
            const s = store.read();
            return send(res, 200, { hasKey: Boolean(s.geminiKey || process.env.GEMINI_API_KEY), fromEnv: !s.geminiKey && Boolean(process.env.GEMINI_API_KEY), model: s.model || DEFAULT_MODEL, defaultModel: DEFAULT_MODEL, file: store.file });
          }
          if (url.pathname === '/__book/settings' && req.method === 'POST') {
            const body = await readBody(req);
            const s = store.read();
            if (typeof body.geminiKey === 'string') { if (body.geminiKey.trim()) s.geminiKey = body.geminiKey.trim(); else delete s.geminiKey; }
            if (typeof body.model === 'string') { if (body.model.trim()) s.model = body.model.trim(); else delete s.model; }
            store.write(s);
            return send(res, 200, { ok: true });
          }
          if (url.pathname === '/__book/publish' && req.method === 'GET') {
            return send(res, 200, { ...(await publishStatus(REPO)), lastPr: store.read().lastPr ?? null });
          }
          if (url.pathname === '/__book/publish' && req.method === 'POST') {
            const out = await publishBook(REPO, await readBody(req));
            store.write({ ...store.read(), lastPr: { number: out.number, url: out.url, branch: out.branch } });
            return send(res, 200, out);
          }
          // the practices (practices-data.mjs): read, save, publish
          if (url.pathname === '/__practices/data' && req.method === 'GET') {
            if (url.searchParams.get('at') === 'HEAD') return send(res, 200, await practicesAtHead(REPO, readPractices, { ITEMS_PATH, CATALOG_FILES }));
            return send(res, 200, readPractices(REPO));
          }
          if (url.pathname === '/__practices/data' && req.method === 'POST') {
            const body = await readBody(req);
            return send(res, 200, { ...savePractices(REPO, body.changes), ...readPractices(REPO) });
          }
          if (url.pathname === '/__practices/publish' && req.method === 'GET') {
            return send(res, 200, { ...(await practicesPublishStatus(REPO)), lastPr: store.read().lastPracticesPr ?? null });
          }
          if (url.pathname === '/__practices/publish' && req.method === 'POST') {
            const out = await publishPractices(REPO, await readBody(req));
            store.write({ ...store.read(), lastPracticesPr: { number: out.number, url: out.url, branch: out.branch } });
            return send(res, 200, out);
          }
          if (url.pathname === '/__book/pr' && req.method === 'GET') {
            const number = Number(url.searchParams.get('number'));
            if (!Number.isInteger(number) || number <= 0) return send(res, 400, { error: 'bad pull request number' });
            return send(res, 200, await prStatus(REPO, number));
          }
          if (url.pathname === '/__book/merge' && req.method === 'POST') {
            const body = await readBody(req);
            const number = Number(body.number);
            if (!Number.isInteger(number) || number <= 0) return send(res, 400, { error: 'bad pull request number' });
            return send(res, 200, await mergePr(REPO, number, { auto: Boolean(body.auto) }));
          }
          if (url.pathname === '/__book/translate' && req.method === 'POST') return send(res, 200, await translate(store.read(), await readBody(req)));
          return send(res, 404, { error: 'not found' });
        } catch (e) {
          return send(res, e.status ?? 500, { error: e.message ?? String(e) });
        }
      });
    },
  };
}

/** Starts the editor's server and gives its address. `settingsDir` is where the Gemini key is kept. */
export async function startEditorServer({ settingsDir = defaultSettingsDir(), port = 5190 } = {}) {
  const vitePath = join(REPO, 'node_modules', 'vite', 'dist', 'node', 'index.js');
  const { createServer } = await import(existsSync(vitePath) ? pathToFileURL(vitePath).href : 'vite');
  const store = settingsStore(settingsDir);
  const server = await createServer({
    root: REPO,
    configFile: join(REPO, 'vite.config.ts'),
    plugins: [bookApi(store)],
    server: { host: '127.0.0.1', port, strictPort: false, open: false },
    clearScreen: false,
    logLevel: 'warn',
  });
  await server.listen();
  const address = server.resolvedUrls?.local?.[0] ?? `http://127.0.0.1:${port}/`;
  return { server, url: new URL(EDITOR_PATH, address).href, origin: new URL(address).origin };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { url } = await startEditorServer();
  console.log(`The Roots book editor: ${url}`);
}

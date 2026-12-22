// The news panel (issue #1188): the version switch, "Don't show this again", the ways to close it, its Markdown, and
// every news file in the repository.
import { existsSync, readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NEWS_FOR, NEWS_SOURCES, newsIdFor, newsItem, parseNews } from '../src/content/news';
import { dismissNews, newsDate, newsDismissed, newsHtml, NewsPanel, startNews } from '../src/game/news-panel';
import { isNewsImage, renderMarkdown } from '../src/game/news-markdown';
import type { MetaStore } from '../src/game/meta';
import { setLocale } from '../src/i18n';
import { LOCALES } from '../src/i18n/locales';

const ID = '0.6.0-practices-update';
const ON = { '0.6.0': ID };
const BUILD = 'v0.6.0-beta · 2612221200';

/** A store in memory that counts what is done to it. */
function memory(initial: string | null = null) {
  const s = { value: initial, reads: 0, writes: 0 };
  const store: MetaStore = { read: () => { s.reads++; return s.value; }, write: v => { s.writes++; s.value = v; } };
  return Object.assign(s, { store });
}

type Listener = (e: any) => void;
/** The panel's element, as far as the panel uses it: it keeps the listeners, so a test sends the real events. */
function fakeRoot() {
  const listeners = new Map<string, Listener>();
  const classes = new Set<string>();
  const scroller = { scrollTop: 0 };
  const root = {
    innerHTML: '', classes, scroller,
    classList: { add: (c: string) => classes.add(c), remove: (c: string) => classes.delete(c) },
    addEventListener: (type: string, fn: Listener) => listeners.set(type, fn),
    querySelector: (sel: string) => sel === '.news-scroll' ? scroller : { focus() { /* the close button */ } },
    querySelectorAll: () => [],
    replaceChildren() { root.innerHTML = ''; },
    contains: () => false,
    send: (type: string, e: object) => listeners.get(type)!({ stopPropagation() { /* counted nowhere */ }, ...e }),
  };
  return root;
}
/** Something inside the card: `closest` finds a close button or nothing. */
const inside = (close: boolean) => ({ closest: () => close ? {} : null, dataset: {} });
const CLOSE_PATHS = ['button', 'outside', 'escape'] as const;

function press(action: string | null, over: object = {}) {
  return { hit: (a: string) => a === action, hitBy: () => null, navigate: () => ({ x: 0, y: 0 }), move: { x: 0, y: 0 }, device: 'keyboard', ...over } as any;
}

function openPanel(store: MetaStore, id = ID) {
  const root = fakeRoot(), closed = vi.fn();
  const panel = new NewsPanel(root as unknown as HTMLElement, { closed, sound: () => undefined });
  const shown = startNews((i, o) => panel.show(i, o), { build: BUILD, switches: { '0.6.0': id }, store });
  const tick = (checked = true) => root.send('change', { target: { dataset: { news: 'hide' }, checked } });
  const close = (how: typeof CLOSE_PATHS[number]) => {
    if (how === 'button') { const target = inside(true); root.send('pointerdown', { target }); root.send('click', { target }); }
    else if (how === 'outside') { root.send('pointerdown', { target: root }); root.send('click', { target: root }); }
    else panel.input(press('back'), 0.016);
  };
  return { root, panel, closed, shown, tick, close };
}

beforeEach(() => { vi.stubGlobal('document', { activeElement: null }); });
afterEach(() => { vi.unstubAllGlobals(); setLocale('en'); });

describe('the version switch', () => {
  it('off: nothing is shown, read or stored', () => {
    const mem = memory(), open = vi.fn();
    expect(startNews(open, { build: BUILD, switches: {}, store: mem.store })).toBeNull();
    expect(startNews(open, { build: 'v0.5.6-dev · 2612221200', switches: ON, store: mem.store })).toBeNull();
    expect(open).not.toHaveBeenCalled();
    expect([mem.reads, mem.writes, mem.value]).toEqual([0, 0, null]);
  });

  it('on: the item of this version opens, and opening stores nothing', () => {
    const mem = memory();
    const { panel, root, shown } = openPanel(mem.store);
    expect(shown).toBe(ID);
    expect(panel.open).toBe(true);
    expect(root.classes.has('show')).toBe(true);
    expect(mem.writes).toBe(0);
  });

  it('matches a release and its hotfixes, never a neighbour', () => {
    for (const b of ['v0.6.0 · 1', 'v0.6.0-dev · 1', 'v0.6.0-beta.f1 · 1', 'v0.6.0.f2 · 1']) expect(newsIdFor(b, ON), b).toBe(ID);
    for (const b of ['v0.5.6-dev · 1', 'v0.6.1 · 1', 'v0.60.0 · 1', 'v0.7.0 · 1', 'v1.0.6 · 1', '']) expect(newsIdFor(b, ON), b).toBeNull();
  });

  it('a preview shows a draft with the switch off, and never touches the store', () => {
    const mem = memory(JSON.stringify({ v: 1, dismissed: [ID] })), open = vi.fn();
    expect(startNews(open, { build: 'v0.5.6-dev · 1', switches: {}, store: mem.store, preview: ID })).toBe(ID);
    open.mock.calls[0][1].dismiss();
    expect([mem.reads, mem.writes]).toEqual([0, 0]);
    expect(startNews(open, { build: BUILD, switches: {}, store: mem.store, preview: 'no-such-news' })).toBeNull();
  });

  it('an id with no file shows nothing', () => {
    expect(openPanel(memory().store, 'no-such-news').shown).toBeNull();
  });
});

describe('"Don\'t show this again"', () => {
  it.each(CLOSE_PATHS)('ticked and closed by %s: the item does not open again, another one does', how => {
    const mem = memory();
    const a = openPanel(mem.store);
    a.tick();
    expect(mem.writes, 'the box alone stores nothing').toBe(0);
    a.close(how);
    expect(JSON.parse(mem.value!)).toEqual({ v: 1, dismissed: [ID] });
    expect(openPanel(mem.store).shown).toBeNull();
    expect(newsDismissed('another-news', mem.store)).toBe(false);
    const otherOnly = memory(JSON.stringify({ v: 1, dismissed: ['another-news'] }));
    expect(openPanel(otherOnly.store).shown, 'a dismissed other id does not hide this one').toBe(ID);
  });

  it.each(CLOSE_PATHS)('closed by %s without the tick, or with the tick taken back: it opens next time', how => {
    const mem = memory();
    openPanel(mem.store).close(how);
    const b = openPanel(mem.store);
    b.tick(); b.tick(false); b.close(how);
    expect(mem.writes).toBe(0);
    expect(openPanel(mem.store).shown).toBe(ID);
  });

  it('keeps every dismissed id, reads a broken record as none, and never writes over a newer one', () => {
    const mem = memory('{broken');
    dismissNews('a', mem.store); dismissNews('b', mem.store); dismissNews('a', mem.store);
    expect(JSON.parse(mem.value!).dismissed).toEqual(['a', 'b']);
    const newer = memory('{"v":2,"dismissed":{}}');
    expect(newsDismissed('a', newer.store)).toBe(false);
    dismissNews('a', newer.store);
    expect(newer.value).toBe('{"v":2,"dismissed":{}}');
  });
});

describe('closing', () => {
  it.each(CLOSE_PATHS)('%s closes it once and gives the menu back', how => {
    const { panel, root, closed, close } = openPanel(memory().store);
    close(how);
    expect(panel.open).toBe(false);
    expect(root.classes.has('show')).toBe(false);
    expect(root.innerHTML).toBe('');
    panel.close();
    expect(closed).toHaveBeenCalledTimes(1);
  });

  it('a click on the text, or a drag that ends outside the card, leaves it open', () => {
    const { panel, root } = openPanel(memory().store);
    root.send('pointerdown', { target: inside(false) });
    root.send('click', { target: inside(false) });
    root.send('click', { target: root });
    expect(panel.open).toBe(true);
  });

  it('the held arrows, the stick and the d-pad scroll it', () => {
    const { panel, root } = openPanel(memory().store);
    panel.input(press(null, { move: { x: 0, y: -1 } }), 0.1);
    expect(root.scroller.scrollTop).toBeCloseTo(60);
    panel.input(press(null, { device: 'gamepad', navigate: () => ({ x: 0, y: 1 }) }), 0.016);
    expect(root.scroller.scrollTop).toBeCloseTo(180);
  });

  it('the Enter that closes it, still held, does not press the menu behind', () => {
    const { panel, root } = openPanel(memory().store);
    const button = { click: () => panel.close() };
    vi.stubGlobal('document', { activeElement: button });
    root.contains = () => true;
    const key = (repeat: boolean) => ({ code: 'Enter', repeat, preventDefault: vi.fn(), stopImmediatePropagation: vi.fn() });
    expect(panel.key(key(false) as any)).toBe(true);
    expect(panel.open).toBe(false);
    const held = key(true);
    expect(panel.key(held as any)).toBe(true);
    expect(held.preventDefault).toHaveBeenCalled();
    expect(panel.key(key(false) as any), 'a new press is the menu\'s').toBe(false);
  });

  it('its element is a dialog that keeps the mouse free', () => {
    expect(readFileSync('index.html', 'utf8')).toMatch(/<div id="news" data-menu role="dialog" aria-modal="true" aria-labelledby="news-title">/);
  });
});

describe('the Markdown', () => {
  const html = (s: string) => renderMarkdown(s).html;

  it('renders headings, lists, quotes, rules and inline marks', () => {
    expect(html('## A *b*\n\none\ntwo **three** ~~four~~ `f`')).toBe('<h3>A <em>b</em></h3><p>one two <strong>three</strong> <s>four</s> <code>f</code></p>');
    expect(html('- a\n  - b\n- c\n\n1. d\n2. e')).toBe('<ul><li>a<ul><li>b</li></ul></li><li>c</li></ul><ol><li>d</li><li>e</li></ol>');
    expect(html('> q\n\n---\nline  \nbreak')).toBe('<blockquote><p>q</p></blockquote><hr><p>line<br>break</p>');
    expect(html('snake_case 2 * 3 \\*x\\*')).toBe('<p>snake_case 2 * 3 *x*</p>');
    expect(html('a\r\n\r\nb')).toBe('<p>a</p><p>b</p>');
  });

  it('renders links, images and colours', () => {
    expect(html('[**a**](https://x.dev/?a=1&b)')).toBe('<p><a href="https://x.dev/?a=1&amp;b" target="_blank" rel="noopener noreferrer"><strong>a</strong></a></p>');
    expect(html('![alt](/news/0.6.0/a.png "cap")')).toBe('<figure><img src="/news/0.6.0/a.png" alt="alt"><figcaption>cap</figcaption></figure>');
    expect(html('[a]{light.gold} [b]{#112233}')).toMatch(/^<p><span style="color:#?[^"]+">a<\/span> <span style="color:#112233">b<\/span><\/p>$/);
  });

  it('shows raw HTML as text and refuses what is not safe, saying so', () => {
    expect(html('<img src=x onerror=alert(1)>')).toBe('<p>&lt;img src=x onerror=alert(1)&gt;</p>');
    for (const s of ['[a](javascript:alert(1))', '![a](https://x.dev/a.png)', '![a](/news/../a.png)', '[a]{red;x:y}', '[a]{constructor}']) {
      const r = renderMarkdown(s);
      expect(r.html, s).not.toMatch(/<a|<img|<span/);
    }
    expect(renderMarkdown('[a](javascript:x)').problems).toHaveLength(1);
    expect(renderMarkdown('![a](https://x.dev/a.png)').problems).toHaveLength(1);
    expect(renderMarkdown('[a]{nope}').problems).toHaveLength(1);
  });
});

describe('the news files', () => {
  const ids = [...new Set(Object.values(NEWS_SOURCES).map(s => parseNews(s).id))];

  it.each(ids)('%s has every language, one id, version and date, and clean Markdown', id => {
    const all = LOCALES.map(l => {
      expect(NEWS_SOURCES, `${id}.${l.code}.md`).toHaveProperty([`${id}.${l.code}`]);
      return newsItem(id, l.code)!;
    });
    for (const item of all) {
      expect([item.id, item.version, item.date]).toEqual([id, all[0].version, all[0].date]);
      expect(renderMarkdown(item.body).problems).toEqual([]);
      if (item.banner) expect(isNewsImage(item.banner), item.banner).toBe(true);
    }
  });

  it('an item switched on exists and has all its images: a player never meets a missing banner', () => {
    for (const id of Object.values(NEWS_FOR)) for (const l of LOCALES) {
      const item = newsItem(id, l.code);
      expect(item, id).not.toBeNull();
      for (const src of [...renderMarkdown(item!.body).images, ...(item!.banner ? [item!.banner] : [])]) expect(existsSync(`public${src}`), src).toBe(true);
    }
  });

  it('a file with a missing field or a bad date is refused', () => {
    const ok = '---\nid: a\nversion: 1\ntitle: t: u\nsubtitle: s\ndate: 2026-12-22\n---\nbody';
    expect(parseNews(ok)).toMatchObject({ title: 't: u', banner: null, body: 'body' });
    expect(() => parseNews(ok.replace('title: t: u\n', ''))).toThrow('title');
    expect(() => parseNews(ok.replace('2026-12-22', '22/12/2026'))).toThrow('date');
    expect(() => parseNews('body')).toThrow('frontmatter');
  });

  it('the panel speaks the player\'s language, and only a preview marks a missing banner', () => {
    setLocale('es');
    const item = newsItem(ID, 'es')!;
    const page = newsHtml(item, { preview: false, ticked: true });
    expect(page).toContain('No volver a mostrar');
    expect(page).toContain('checked');
    expect(page).toContain(item.title);
    expect(page).not.toContain('data-preview');
    expect(newsHtml(item, { preview: true, ticked: false })).toContain('data-preview');
    expect(newsDate('2026-12-22')).toBe('22 de diciembre de 2026');
  });
});

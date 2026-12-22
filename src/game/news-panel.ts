// The news panel (docs/design/built/feel/NEWS.md): a window over the menu that announces a release. Its text is a Markdown
// file (src/content/news/); this module decides whether it opens, remembers "Don't show this again" and draws it.
// Opened only through Hud.openNews.

import { newsIdFor, newsItem, type NewsItem } from '../content/news';
import { locale, t } from '../i18n';
import type { Input } from '../input/input';
import { localStore, type MetaStore } from './meta';
import { escapeHtml as esc, isNewsImage, renderMarkdown } from './news-markdown';

/** The news the player asked not to see again: `{ v: 1, dismissed: [ids] }`. Written only by a ticked box. */
export const NEWS_KEY = 'the-roots.news';
const NEWS_VERSION = 1;
export const newsStore: MetaStore = localStore(NEWS_KEY);

function readDismissed(store: MetaStore): { ids: string[]; readOnly: boolean } {
  try {
    const o = JSON.parse(store.read() ?? 'null');
    if (o?.v > NEWS_VERSION) return { ids: [], readOnly: true }; // a newer build's record is never written over
    if (o?.v === NEWS_VERSION && Array.isArray(o.dismissed)) return { ids: o.dismissed.filter((x: unknown) => typeof x === 'string'), readOnly: false };
  } catch { /* a broken record reads as none */ }
  return { ids: [], readOnly: false };
}

export const newsDismissed = (id: string, store: MetaStore = newsStore) => readDismissed(store).ids.includes(id);

export function dismissNews(id: string, store: MetaStore = newsStore): void {
  const { ids, readOnly } = readDismissed(store);
  if (readOnly || ids.includes(id)) return;
  try { store.write(JSON.stringify({ v: NEWS_VERSION, dismissed: [...ids, id] })); } catch { /* not remembered */ }
}

export interface NewsStart {
  /** The build stamp (APP_VERSION). */
  build: string;
  /** `?news=<id>`: a draft to look at, on a development or preview build. It ignores the switch and stores nothing. */
  preview?: string | null;
  store?: MetaStore;
  /** The switch, for the tests. */
  switches?: Readonly<Record<string, string>>;
}

/** Opens the news of this build when the menu is reached. Returns the id shown, or null when there is none to show. */
export function startNews(open: (id: string, o: { preview: boolean; dismiss: () => void }) => void, o: NewsStart): string | null {
  if (o.preview && newsItem(o.preview, 'en')) {
    open(o.preview, { preview: true, dismiss: () => undefined });
    return o.preview;
  }
  const id = newsIdFor(o.build, o.switches);
  const store = o.store ?? newsStore;
  if (!id || !newsItem(id, 'en') || newsDismissed(id, store)) return null;
  open(id, { preview: false, dismiss: () => dismissNews(id, store) });
  return id;
}

/** The item's date in the player's language. */
export function newsDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(locale(), { dateStyle: 'long', timeZone: 'UTC' });
}

export function newsHtml(item: NewsItem, o: { preview: boolean; ticked: boolean }): string {
  const banner = item.banner && isNewsImage(item.banner)
    ? `<div class="news-banner" data-pending="${esc(t('news.bannerPending'))}"${o.preview ? ' data-preview' : ''}><img src="${esc(item.banner)}" alt="${esc(item.bannerAlt)}"></div>`
    : '';
  return `<div class="card slate">
    <button type="button" class="news-x" data-news="close" title="${esc(t('news.close'))}" aria-label="${esc(t('news.close'))}">✕</button>
    <div class="news-scroll">${banner}<div class="news-text">
      <header><h2 id="news-title">${esc(item.title)}</h2><p class="news-subtitle">${esc(item.subtitle)}</p><time datetime="${esc(item.date)}">${esc(newsDate(item.date))}</time></header>
      <div class="news-body">${renderMarkdown(item.body).html}</div>
    </div></div>
    <footer><label><input type="checkbox" data-news="hide"${o.ticked ? ' checked' : ''}><span>${esc(t('news.hide'))}</span></label>
      <button type="button" class="news-close" data-news="close">${esc(t('news.close'))}</button></footer>
  </div>`;
}

const SCROLL_SPEED = 600; // px a second, as the practice card
const SCROLL_STEP = 120;  // px for one press of the d-pad

type NewsInput = Pick<Input, 'hit' | 'hitBy' | 'navigate' | 'move' | 'device'>;

export class NewsPanel {
  private shown: { id: string; preview: boolean; dismiss: () => void } | null = null;
  private ticked = false;
  /** The press in progress began on the backdrop: a drag out of the card must not close it (#521). */
  private pressedBackdrop = false;
  /** The key that closed the panel, while it is held: its repeats must not press the menu's button behind. */
  private closingKey: string | null = null;

  constructor(private readonly root: HTMLElement, private readonly on: { closed(): void; sound(cue: 'back' | 'toggle'): void }) {
    root.addEventListener('pointerdown', e => { this.pressedBackdrop = e.target === root; });
    root.addEventListener('click', e => {
      e.stopPropagation(); // the menu behind reads clicks on the window
      const target = e.target as HTMLElement;
      if (target === root ? this.pressedBackdrop : target.closest('[data-news="close"]')) this.close();
    });
    root.addEventListener('change', e => {
      const box = e.target as HTMLInputElement;
      if (box.dataset.news !== 'hide') return;
      this.ticked = box.checked;
      this.on.sound('toggle');
    });
    // a banner that is not there yet: a marked frame in a preview, nothing at all for a player ('error' does not bubble)
    root.addEventListener('error', e => (e.target as HTMLElement).closest?.('.news-banner')?.classList.add('missing'), true);
  }

  get open(): boolean { return this.shown !== null; }

  show(id: string, o: { preview: boolean; dismiss: () => void }): void {
    this.shown = { id, ...o };
    this.ticked = false;
    this.draw();
    this.root.classList.add('show');
    this.root.querySelector<HTMLElement>('.news-close')?.focus({ preventScroll: true });
  }

  /** Every way out comes here, so the box counts whichever one the player takes. */
  close(): void {
    if (!this.shown) return;
    const { dismiss } = this.shown;
    this.shown = null;
    if (this.ticked) dismiss();
    this.root.classList.remove('show');
    this.root.replaceChildren();
    this.on.sound('back');
    this.on.closed();
  }

  /** The language changed: the same item, at the same place, with the box as it was. */
  relocalize(): void {
    if (!this.shown) return;
    const top = this.scroller?.scrollTop ?? 0;
    this.draw();
    if (this.scroller) this.scroller.scrollTop = top;
  }

  private get scroller() { return this.root.querySelector<HTMLElement>('.news-scroll'); }

  private draw(): void {
    const item = this.shown && newsItem(this.shown.id, locale());
    if (item) this.root.innerHTML = newsHtml(item, { preview: this.shown!.preview, ticked: this.ticked });
  }

  private controls(): HTMLElement[] { return [...this.root.querySelectorAll<HTMLElement>('button,input,a[href]')]; }

  private moveFocus(step: number): void {
    const all = this.controls(), at = all.indexOf(document.activeElement as HTMLElement);
    all[at < 0 ? 0 : (at + step + all.length) % all.length]?.focus();
  }

  /** One frame of the `news` context (Game.frame). A pointer acts through its own click; Enter and Space through `key`. */
  input(inp: NewsInput, dt: number): void {
    if (inp.hit('back')) { this.close(); return; }
    if (inp.hitBy('confirm') === 'gamepad') {
      (this.root.contains(document.activeElement) ? document.activeElement as HTMLElement : null)?.click();
      return;
    }
    const n = inp.navigate();
    if (n.x) this.moveFocus(n.x);
    // held arrows and the stick are `move`; the d-pad is not, so it scrolls a step for each press
    const dy = -inp.move.y * SCROLL_SPEED * dt + (inp.device === 'gamepad' ? n.y * SCROLL_STEP : 0);
    if (dy && this.scroller) this.scroller.scrollTop += dy;
  }

  /** A key press, before the menu and the game see it. True when it is the panel's. */
  key(e: KeyboardEvent): boolean {
    if (!e.repeat) this.closingKey = null;
    if (!this.open) {
      if (this.closingKey !== e.code) return false;
      e.preventDefault(); e.stopImmediatePropagation();
      return true;
    }
    if (e.code === 'Tab') {
      e.preventDefault(); e.stopImmediatePropagation();
      this.moveFocus(e.shiftKey ? -1 : 1);
    } else if (e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault(); e.stopImmediatePropagation();
      const focused = document.activeElement as HTMLElement | null;
      if (!e.repeat && focused && this.root.contains(focused)) {
        focused.click();
        if (!this.open) this.closingKey = e.code;
      }
    }
    return true; // Escape and the arrows go on to the input table (`back`, `move`)
  }
}

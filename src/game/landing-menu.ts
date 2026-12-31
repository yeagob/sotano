import { locale, t, type MessageKey } from '../i18n';
import { isMuted } from '../audio/mix';

export type Page = 'home' | 'options' | 'controls' | 'graphics' | 'language' | 'sound' | 'journal' | 'credits' | 'restart' | 'saves' | 'replace-save' | 'achievements' | 'bestiary' | 'bestiary-entry';

export interface Spot { readonly left: number; readonly top: number; readonly width: number; readonly height: number }

export function gridTarget(spots: readonly Spot[], at: number, step: number): number {
  const from = spots[at], middle = (s: Spot) => s.left + s.width / 2;
  const ahead = spots.map((s, i) => ({ s, i })).filter(({ s }) =>
    step > 0 ? s.top >= from.top + from.height * 0.5 : s.top + s.height <= from.top + from.height * 0.5);
  if (!ahead.length) return -1;
  const row = ahead.reduce((a, b) => (step > 0 ? b.s.top < a.s.top : b.s.top > a.s.top) ? b : a).s.top;
  return ahead.filter(({ s }) => Math.abs(s.top - row) < 2)
    .reduce((a, b) => Math.abs(middle(b.s) - middle(from)) < Math.abs(middle(a.s) - middle(from)) ? b : a).i;
}

/** The title and pause share one menu. Back returns focus to the control which opened a section. */
export class LandingMenu {
  private history: { page: Page; trigger: HTMLElement | null }[] = [];
  private page: Page = 'home';
  private entered = false;
  /** Called each time a page is shown, before it takes focus: a section that draws from live data draws here (achievements-page.ts). */
  private shownHooks = new Map<Page, () => void>();
  private leftHooks: { pages: readonly Page[]; fn: () => void }[] = [];

  constructor(private overlay: HTMLElement) {
    overlay.addEventListener('click', e => {
      const button = (e.target as HTMLElement).closest<HTMLElement>('[data-page-link], #menu-back');
      if (!button) return;
      e.stopPropagation();
      if (button.id === 'menu-back') this.back();
      else this.open(button.dataset.pageLink as Page, button);
    });
    this.refresh();
  }

  get inSection() { return this.page !== 'home'; }
  get current(): Page { return this.page; }
  get started() { return this.entered; }

  /** Runs `fn` each time `page` is shown. */
  whenShown(page: Page, fn: () => void) { this.shownHooks.set(page, fn); }

  whenLeft(pages: readonly Page[], fn: () => void) { this.leftHooks.push({ pages, fn }); }

  enteredPlay() {
    if (!this.entered) {
      this.entered = true;
      this.overlay.dataset.phase = 'pause';
      this.refresh();
    }
    if (this.inSection) this.home();
  }

  set awake(on: boolean) { this.overlay.classList.toggle('awake', on); }

  set question(key: MessageKey) {
    const line = this.overlay.querySelector<HTMLElement>('.tagline');
    if (!line || line.dataset.i18n === key) return;
    line.dataset.i18n = key;
    line.textContent = t(key);
  }

  title() {
    this.entered = false;
    this.overlay.dataset.phase = 'title';
    this.refresh();
    this.home();
  }

  home() {
    this.history = [];
    this.show('home');
  }

  open(page: Page, trigger: HTMLElement | null = null) {
    if (page === 'home') { this.home(); this.focusPlay(); return; }
    if (page !== this.page) this.history.push({ page: this.page, trigger });
    this.show(page);
    const section = this.overlay.querySelector<HTMLElement>('[data-menu-page="' + page + '"]');
    const first = section?.querySelector<HTMLElement>('button:not([hidden]),input,a');
    (first ?? this.overlay.querySelector<HTMLElement>('#menu-back'))?.focus({ preventScroll: true });
  }

  back(): boolean {
    const last = this.history.pop();
    if (!last) return false;
    this.show(last.page);
    if (last.trigger?.isConnected) last.trigger.focus({ preventScroll: true });
    else this.focusPlay();
    return true;
  }

  private show(page: Page) {
    const left = this.leftHooks.filter(h => h.pages.includes(this.page) && !h.pages.includes(page));
    this.page = page;
    this.overlay.dataset.page = page;
    this.overlay.querySelector<HTMLElement>('.section-pages')!.hidden = page === 'home';
    for (const section of this.overlay.querySelectorAll<HTMLElement>('[data-menu-page]')) {
      section.hidden = section.dataset.menuPage !== page;
    }
    for (const hook of left) hook.fn();
    this.shownHooks.get(page)?.();
    this.overlay.scrollTop = 0;
  }

  refresh() {
    const lang = this.overlay.querySelector<HTMLButtonElement>('.utility[data-page-link="language"]')!;
    const sound = this.overlay.querySelector<HTMLButtonElement>('.utility[data-page-link="sound"]')!;
    lang.title = t('intro.language');
    lang.setAttribute('aria-label', lang.title);
    this.overlay.querySelector<HTMLElement>('#locale-code')!.textContent = locale().toUpperCase();
    sound.title = t('menu.sound');
    sound.setAttribute('aria-label', sound.title);
    sound.classList.toggle('muted', isMuted('music') && isMuted('sfx'));
    this.overlay.querySelector<HTMLElement>('#play-label')!.textContent = t(this.entered ? 'menu.continue' : 'menu.play');
  }

  private controls() {
    return [...this.overlay.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input,[role="button"][tabindex],[data-focus][tabindex]')]
      .filter(el => el.getClientRects().length > 0);
  }

  private focusPlay() { this.overlay.querySelector<HTMLElement>('#play')?.focus(); }

  navigate(step: number, horizontal = false) {
    // a volume bar takes the arrows as its -/+ buttons do (#618); the field of view bar below is the same
    const volume = document.activeElement instanceof HTMLInputElement ? document.activeElement.dataset.volumeInput : undefined;
    if (horizontal && volume) {
      this.overlay.querySelector<HTMLElement>(`[data-volume="${volume}"][data-step="${step < 0 ? -1 : 1}"]`)?.click();
      return;
    }
    if (horizontal && document.activeElement?.id === 'fov') {
      this.overlay.querySelector<HTMLElement>(step < 0 ? '[data-act="fov-down"]' : '[data-act="fov-up"]')?.click();
      return;
    }
    // the brightness bar (issue #906) takes the arrows the same way
    if (horizontal && document.activeElement?.id === 'brightness') {
      this.overlay.querySelector<HTMLElement>(step < 0 ? '[data-act="bright-down"]' : '[data-act="bright-up"]')?.click();
      return;
    }
    if (horizontal && document.activeElement?.id === 'look-speed') {
      this.overlay.querySelector<HTMLElement>(step < 0 ? '[data-act="look-down"]' : '[data-act="look-up"]')?.click();
      return;
    }
    const controls = this.controls();
    const at = controls.indexOf(document.activeElement as HTMLElement);
    if (at < 0 && !this.inSection) { this.focusPlay(); return; }
    if (!horizontal && at >= 0 && controls[at].closest('[data-grid]')) {
      const next = gridTarget(controls.map(el => el.getBoundingClientRect()), at, step);
      if (next >= 0) { controls[next].focus(); return; }
    }
    controls[(at + step + controls.length) % controls.length]?.focus();
  }

  activate() {
    const focused = document.activeElement as HTMLElement;
    if (this.controls().includes(focused)) focused.click();
    else if (!this.inSection) this.overlay.querySelector<HTMLElement>('#play')?.click();
  }
}

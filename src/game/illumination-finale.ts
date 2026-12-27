// Typography, timing and controls of the ending only. The leap, ride and achievement stay in Totality/Game.
import { onLocaleChange, t } from '../i18n';
import { CARD_AT } from '../sky/totality/ascension';
import { finaleFrame, FINALE_LINES, FINALE_MORNING } from '../sky/totality/finale-timing';
import { afterlightEngraving, AFTERLIGHT_LINES, afterlightFrame } from './platinum-afterlight';
import './illumination-finale.css';

const NS = 'http://www.w3.org/2000/svg';
function ornament() {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 320 64');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('sun-finale__engraving');
  const shapes = [
    'M 116 32 H 15 L 23 25 M 15 32 L 23 39 M 204 32 H 305 L 297 25 M 305 32 L 297 39',
    'M 160 4 L 188 32 L 160 60 L 132 32 Z',
    'M 160 15 A 17 17 0 1 1 159.99 15 Z M 160 23 V 41 M 151 32 H 169',
    'M 121 32 L 126 27 L 131 32 L 126 37 Z M 189 32 L 194 27 L 199 32 L 194 37 Z',
  ];
  for (const d of shapes) {
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', d);
    path.setAttribute('pathLength', '1');
    svg.append(path);
  }
  return svg;
}

export class IlluminationFinale {
  private readonly root = document.createElement('section');
  private readonly chapter = document.createElement('h2');
  private readonly action = document.createElement('button');
  private readonly spoken = document.createElement('p');
  private readonly lines = FINALE_LINES.map(() => document.createElement('p'));
  private engraving = ornament();
  private pageStart: number | null = null;
  private readonly morning = [0, 1].map(() => document.createElement('p'));
  private wokeAt: number | null = null;
  private unlisten: (() => void) | null = null;
  private shown = 0;
  private permitted = false;
  private t = CARD_AT;
  confirmed = false;

  get clock() { return this.t; }
  get afterlightClock() { return this.pageStart === null ? null : this.t - this.pageStart; }

  constructor(start: number, private readonly platinum = false) {
    this.t = Math.max(CARD_AT, start);
    this.root.className = 'sun-finale';
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.setAttribute('aria-labelledby', 'sun-finale-title');
    this.root.tabIndex = -1;
    const inner = document.createElement('div');
    inner.className = 'sun-finale__type';
    this.chapter.id = 'sun-finale-title';
    this.action.type = 'button';
    this.action.hidden = true;
    this.action.addEventListener('click', () => this.confirm());
    this.spoken.className = 'sun-finale__sr';
    this.spoken.setAttribute('aria-live', 'polite');
    for (const p of this.lines) { p.setAttribute('aria-hidden', 'true'); p.className = 'sun-finale__line'; }
    inner.append(this.engraving, this.chapter, ...this.lines, this.action, this.spoken);
    this.root.append(inner);
    this.root.addEventListener('keydown', e => {
      if (e.key === 'Tab') {
        e.preventDefault();
        if (this.permitted) this.action.focus({ preventScroll: true });
        else this.root.focus({ preventScroll: true });
      }
    });
    this.translate();
    this.unlisten = onLocaleChange(() => this.translate());
    document.body.append(this.root);
    this.root.focus({ preventScroll: true });
    this.step(0);
  }

  private translate() {
    const coda = this.pageStart !== null;
    this.chapter.textContent = t(coda ? 'sun.platinum.title' : 'sun.finale.title');
    this.action.textContent = t(this.platinum && !coda ? 'sun.platinum.turn' : 'sun.finale.return');
    const page = coda ? AFTERLIGHT_LINES : FINALE_LINES;
    for (let i = 0; i < page.length; i++) this.lines[i].textContent = t(page[i].key);
    if (this.shown) this.spoken.textContent = this.lines[this.shown - 1].textContent;
    for (const p of this.morning) p.textContent = t('sun.finale.morning');
  }

  step(dt: number) {
    this.t += Math.max(0, dt);
    if (this.wokeAt !== null) {
      const since = this.t - this.wokeAt;
      if (since >= FINALE_MORNING.SECOND) this.morning[1].classList.add('drawn');
      if (since >= FINALE_MORNING.END) this.confirmed = true;
      return;
    }
    const f = this.pageStart === null ? finaleFrame(this.t) : afterlightFrame(this.t - this.pageStart);
    if (f.count > this.shown) {
      if (this.pageStart !== null) {
        for (let i = this.shown; i < f.count; i++) this.engraving.children[i].classList.add('drawn');
        this.engraving.setAttribute('data-beat', String(f.count));
        for (const p of this.lines) {
          p.classList.remove('drawn');
          p.setAttribute('aria-hidden', 'true');
        }
      }
      for (let i = this.pageStart === null ? this.shown : f.count - 1; i < f.count; i++) {
        const p = this.lines[i];
        p.classList.add('drawn');
        p.removeAttribute('aria-hidden');
      }
      this.shown = f.count;
      this.spoken.textContent = this.lines[this.shown - 1].textContent;
    }
    if (!this.permitted && f.ready) {
      this.permitted = true;
      this.action.hidden = false;
      this.action.focus({ preventScroll: true });
    }
  }

  confirm(): boolean {
    if (this.wokeAt !== null) { this.confirmed = true; return true; }
    if (!this.permitted || this.confirmed) return false;
    if (this.platinum && this.pageStart === null) {
      this.pageStart = this.t; // a reader may stay in Unity as long as they wish
      this.shown = 0;
      this.permitted = false;
      this.action.hidden = true;
      this.spoken.textContent = '';
      while (this.lines.length < AFTERLIGHT_LINES.length) {
        const p = document.createElement('p');
        p.className = 'sun-finale__line';
        this.lines.push(p);
        this.action.before(p);
      }
      for (let i = 0; i < this.lines.length; i++) {
        const p = this.lines[i];
        p.classList.remove('drawn');
        p.setAttribute('aria-hidden', 'true');
        p.hidden = i >= AFTERLIGHT_LINES.length;
      }
      const tree = afterlightEngraving();
      this.engraving.replaceWith(tree);
      this.engraving = tree;
      this.root.classList.add('sun-finale--afterlight');
      this.translate();
      this.root.focus({ preventScroll: true });
      this.step(0);
      return false; // first activation turns the page; the game must not end yet
    }
    this.wokeAt = this.t;
    const page = this.chapter.parentElement!;
    page.replaceChildren(...this.morning, this.spoken);
    page.classList.add('sun-finale__morning');
    for (const p of this.morning) p.className = 'sun-finale__line';
    this.morning[0].classList.add('drawn');
    this.spoken.textContent = this.morning[0].textContent;
    this.root.focus({ preventScroll: true });
    return true;
  }

  dispose() {
    this.unlisten?.();
    this.unlisten = null;
    this.root.remove();
  }
}

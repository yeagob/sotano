// Typography, timing and controls of the ending only. The leap, ride and achievement stay in Totality/Game.
import { onLocaleChange, t } from '../i18n';
import { CARD_AT } from '../sky/totality/ascension';
import { finaleFrame, FINALE_LINES } from '../sky/totality/finale-timing';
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
  private unlisten: (() => void) | null = null;
  private shown = 0;
  private permitted = false;
  private t = CARD_AT;
  confirmed = false;

  get clock() { return this.t; }

  constructor(start: number) {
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
    inner.append(ornament(), this.chapter, ...this.lines, this.action, this.spoken);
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
    this.chapter.textContent = t('sun.finale.title');
    this.action.textContent = t('sun.finale.return');
    for (let i = 0; i < this.lines.length; i++) this.lines[i].textContent = t(FINALE_LINES[i].key);
    if (this.shown) this.spoken.textContent = this.lines[this.shown - 1].textContent;
  }

  step(dt: number) {
    this.t += Math.max(0, dt);
    const f = finaleFrame(this.t);
    if (f.count > this.shown) {
      for (let i = this.shown; i < f.count; i++) {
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
    if (!this.permitted || this.confirmed) return false;
    this.confirmed = true;
    return true;
  }

  dispose() {
    this.unlisten?.();
    this.unlisten = null;
    this.root.remove();
  }
}

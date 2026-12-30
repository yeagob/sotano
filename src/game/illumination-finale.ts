// Typography, timing and controls of the ending only. The leap, ride and achievement stay in Totality/Game.
import { onLocaleChange, t } from '../i18n';
import { ITEM_BY_ID } from '../content/items';
import { LUCID_DREAM_ID } from '../content/items/luciddream';
import { iconDataUrl } from '../render/icons';
import { CARD_AT } from '../sky/totality/ascension';
import { finaleFrame, FINALE_LINES, FINALE_MORNING_S } from '../sky/totality/finale-timing';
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
  private readonly morning = document.createElement('p');
  private wokeAt: number | null = null;
  private unlisten: (() => void) | null = null;
  private shown = 0;
  private awakeningShown = false;
  private awakeningAt = 0;
  private readonly reward = document.createElement('div');
  private readonly earned = document.createElement('h2');
  private readonly achievementName = document.createElement('p');
  private readonly unlock = document.createElement('p');
  private readonly gift = document.createElement('p');
  private permitted = false;
  private t = CARD_AT;
  confirmed = false;

  get clock() { return this.t; }
  get afterlightClock() { return this.pageStart === null ? null : this.t - this.pageStart; }

  constructor(start: number, private readonly platinum = false, private readonly onAwakening?: () => void) {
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
    this.morning.textContent = t('sun.finale.morning');
    if (this.wokeAt !== null) {
      this.spoken.textContent = this.morning.textContent;
      return;
    }
    if (this.awakeningShown) {
      this.earned.textContent = t('achievement.card.kicker');
      this.achievementName.textContent = t('achievement.sun.illumination.name');
      this.unlock.textContent = t('toast.lucidUnlocked');
      this.gift.textContent = t('sun.finale.gift');
      this.action.textContent = t('sun.finale.return');
      this.spoken.textContent = [this.earned, this.achievementName, this.unlock, this.gift].map(p => p.textContent).join('. ');
      return;
    }
    const coda = this.pageStart !== null;
    this.chapter.textContent = t(coda ? 'sun.platinum.title' : 'sun.finale.title');
    this.action.textContent = t(this.platinum && !coda ? 'sun.platinum.turn' : this.onAwakening ? 'sun.finale.rewardNext' : 'sun.finale.return');
    const page = coda ? AFTERLIGHT_LINES : FINALE_LINES;
    for (let i = 0; i < page.length; i++) this.lines[i].textContent = t(page[i].key);
    if (this.shown) this.spoken.textContent = this.lines[this.shown - 1].textContent;
  }

  step(dt: number) {
    this.t += Math.max(0, dt);
    if (this.wokeAt !== null) {
      if (this.t - this.wokeAt >= FINALE_MORNING_S) this.confirmed = true;
      return;
    }
    if (this.awakeningShown) {
      if (this.action.disabled && this.t - this.awakeningAt >= 1) {
        this.action.disabled = false;
        this.action.focus({ preventScroll: true });
      }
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
    if (!this.permitted || this.confirmed || this.action.disabled) return false;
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
    if (this.onAwakening && !this.awakeningShown) {
      this.awakeningShown = true;
      this.awakeningAt = this.t;
      this.action.disabled = true;
      const def = ITEM_BY_ID.get(LUCID_DREAM_ID)!;
      const image = document.createElement('img');
      image.src = iconDataUrl(def, 3);
      image.alt = '';
      this.earned.id = 'sun-finale-reward-title';
      this.achievementName.className = 'sun-finale__reward-name';
      this.unlock.className = 'sun-finale__reward-unlock';
      this.gift.className = 'sun-finale__reward-gift';
      this.reward.className = 'sun-finale__reward';
      this.reward.append(this.earned, this.achievementName, image, this.unlock, this.gift, this.action, this.spoken);
      this.root.replaceChildren(this.reward);
      this.root.classList.remove('sun-finale--afterlight');
      this.root.setAttribute('aria-labelledby', this.earned.id);
      this.translate();
      this.root.focus({ preventScroll: true });
      this.onAwakening();
      return false;
    }
    this.wokeAt = this.t;
    const page = this.awakeningShown ? this.reward : this.chapter.parentElement!;
    page.replaceChildren(this.morning, this.spoken);
    this.morning.id = 'sun-finale-morning';
    this.root.setAttribute('aria-labelledby', this.morning.id);
    this.morning.className = 'sun-finale__line drawn';
    this.spoken.textContent = this.morning.textContent;
    this.root.focus({ preventScroll: true });
    return true;
  }

  dispose() {
    this.unlisten?.();
    this.unlisten = null;
    this.root.remove();
  }
}

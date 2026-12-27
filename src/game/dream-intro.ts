import type * as THREE from 'three';
import { DreamAudio } from '../audio/dream-audio';
import { audioContext, unlockAudio } from '../audio/sfx';
import { DreamClock, DreamStart, dreamFrame, type DreamFrame, type DreamLine } from '../content/dream-intro';
import { locale, t } from '../i18n';
import { activeDevice } from '../input/input';
import { DreamBedroom } from '../render/dream-bedroom';
import './dream-intro.css';

export class DreamIntro {
  private readonly start = new DreamStart();
  private readonly clock = new DreamClock();
  private readonly audio = new DreamAudio(locale());
  private readonly view: DreamBedroom;
  private readonly root = document.createElement('div');
  private readonly line = document.createElement('p');
  private readonly startLine = document.createElement('p');
  private readonly skipLine = document.createElement('p');
  private shown: DreamLine | null = null;
  private frame: DreamFrame;
  private heldKey: string | null = null;
  private closed = false;
  skipped = false;
  private warmed = false;

  constructor(atlas: THREE.Texture, brightness: number, private readonly calm: boolean, private readonly released: () => void) {
    this.view = new DreamBedroom(atlas, brightness, calm);
    this.frame = dreamFrame(0, calm);
    const touch = activeDevice() === 'touch';
    this.root.id = 'dream';
    this.root.dataset.menu = '';
    this.line.className = 'line';
    this.line.setAttribute('role', 'status');
    this.startLine.className = 'start';
    this.startLine.textContent = t(touch ? 'dream.start.touch' : 'dream.start');
    this.skipLine.className = 'skip';
    this.skipLine.textContent = t(touch ? 'dream.skip.touch' : 'dream.skip');
    this.root.append(this.line, this.startLine, this.skipLine);
    this.root.addEventListener('pointerdown', () => this.press());
    this.root.addEventListener('pointerup', unlockAudio);
    this.root.addEventListener('touchend', e => { e.preventDefault(); unlockAudio(); }, { passive: false });
    addEventListener('keydown', this.onKey, true);
    addEventListener('keyup', this.onKeyUp, true);
    document.body.append(this.root);
    document.body.classList.add('dreaming');
    unlockAudio();
  }

  private readonly onKey = (e: KeyboardEvent) => {
    if (this.closed && e.code !== this.heldKey) return;
    if (e.ctrlKey || e.metaKey || e.altKey || /^F\d+$/.test(e.code)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (this.closed || e.repeat) return;
    this.heldKey = e.code;
    this.press();
  };

  private readonly onKeyUp = (e: KeyboardEvent) => {
    if (e.code !== this.heldKey) return;
    this.heldKey = null;
    if (this.closed) this.unlisten();
  };

  private unlisten() {
    removeEventListener('keydown', this.onKey, true);
    removeEventListener('keyup', this.onKeyUp, true);
    this.released();
  }

  press() {
    unlockAudio();
    if (this.start.armed) this.skipped = true;
    else this.start.press();
  }

  get done() { return this.clock.done; }
  get time() { return this.clock.t; }
  get covering() { return this.frame.veil >= 1 && this.warmed; }

  step(dt: number, ready: boolean, upright: boolean) {
    this.audio.load();
    this.start.step(dt, audioContext()?.state === 'running' && upright, this.audio.loaded);
    if (this.start.running && !this.audio.stalled) {
      const behind = this.audio.behind(this.clock.t + dt);
      this.clock.step(dt + (behind > 0.08 && behind < 1 ? behind : 0), ready);
      this.audio.step(this.clock.t);
    }
    this.frame = dreamFrame(this.clock.t, this.calm);
    if (this.frame.line !== this.shown) {
      this.shown = this.frame.line;
      if (this.shown) this.line.textContent = t(`dream.${this.shown}`);
      this.line.classList.toggle('on', !!this.shown);
    }
    this.startLine.classList.toggle('on', this.start.asking);
    this.skipLine.classList.toggle('on', this.start.running && this.frame.hint);
  }

  render(renderer: THREE.WebGLRenderer, drawn: boolean) {
    this.warmed ||= drawn;
    this.view.render(renderer, this.clock.t, this.frame, innerWidth / innerHeight);
  }

  close() {
    this.closed = true;
    if (this.done) this.audio.finish(this.clock.t);
    else this.audio.stop();
    if (this.heldKey) addEventListener('blur', () => this.unlisten(), { once: true });
    else this.unlisten();
    this.view.dispose();
    this.root.remove();
    document.body.classList.remove('dreaming');
    if (!this.done) return;
    document.body.classList.add('dreamt');
    setTimeout(() => document.body.classList.remove('dreamt'), 1000);
  }
}

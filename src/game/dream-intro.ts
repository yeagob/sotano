import type * as THREE from 'three';
import { DreamAudio } from '../audio/dream-audio';
import { DreamClock, dreamFrame, type DreamFrame, type DreamLine } from '../content/dream-intro';
import { locale, t } from '../i18n';
import { activeDevice } from '../input/input';
import { DreamBedroom } from '../render/dream-bedroom';
import './dream-intro.css';

export class DreamIntro {
  private readonly clock = new DreamClock();
  private readonly audio = new DreamAudio(locale());
  private readonly view: DreamBedroom;
  private readonly root = document.createElement('div');
  private readonly line = document.createElement('p');
  private readonly skipLine = document.createElement('p');
  private shown: DreamLine | null = null;
  private frame: DreamFrame;
  private tapped = false;

  constructor(atlas: THREE.Texture, brightness: number, private readonly calm: boolean, public built: boolean) {
    this.view = new DreamBedroom(atlas, brightness, calm);
    this.frame = dreamFrame(0, calm);
    this.root.id = 'dream';
    this.line.className = 'line';
    this.line.setAttribute('role', 'status');
    this.skipLine.className = 'skip';
    this.skipLine.textContent = t(activeDevice() === 'touch' ? 'dream.skip.touch' : 'dream.skip');
    this.root.append(this.line, this.skipLine);
    this.root.addEventListener('touchstart', e => { e.preventDefault(); this.tapped = true; }, { passive: false });
    this.root.addEventListener('pointerdown', () => { this.tapped = true; });
    document.body.append(this.root);
    document.body.classList.add('dreaming');
  }

  get skipped() { return this.tapped; }
  get done() { return this.clock.done; }
  get time() { return this.clock.t; }
  get covering() { return this.frame.veil >= 1; }

  step(dt: number, ready: boolean) {
    this.built ||= ready;
    this.clock.step(dt, this.built);
    this.frame = dreamFrame(this.clock.t, this.calm);
    this.audio.step(this.clock.t);
    if (this.frame.line !== this.shown) {
      this.shown = this.frame.line;
      if (this.shown) this.line.textContent = t(`dream.${this.shown}`);
      this.line.classList.toggle('on', !!this.shown);
    }
    this.skipLine.classList.toggle('on', this.frame.hint);
  }

  render(renderer: THREE.WebGLRenderer) {
    this.view.render(renderer, this.clock.t, this.frame, innerWidth / innerHeight);
  }

  close(cut: boolean) {
    if (cut) this.audio.stop();
    else this.audio.finish(this.clock.t);
    this.view.dispose();
    this.root.remove();
    document.body.classList.remove('dreaming');
  }
}

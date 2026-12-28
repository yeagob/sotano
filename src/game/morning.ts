import type * as THREE from 'three';
import { MORNING, morningFrame } from '../content/morning';
import { t } from '../i18n';
import { activeDevice } from '../input/input';
import { DreamBedroom } from '../render/dream-bedroom';
import { AnyPress } from './any-press';
import './dream-intro.css';

const MAX_STEP = 0.1;
const HOLD_MAX = 4;

export class Morning {
  private readonly view: DreamBedroom;
  private readonly root = document.createElement('div');
  private readonly skipLine = document.createElement('p');
  private readonly keys: AnyPress;
  private t = 0;
  private held = 0;
  private skipped = false;

  constructor(atlas: THREE.Texture, brightness: number, private readonly calm: boolean, released: () => void) {
    this.view = new DreamBedroom(atlas, brightness, calm, true);
    this.root.id = 'dream';
    this.root.dataset.menu = '';
    this.root.classList.add('bright');
    this.skipLine.className = 'skip';
    this.skipLine.textContent = t(activeDevice() === 'touch' ? 'dream.skip.touch' : 'dream.skip');
    this.root.append(this.skipLine);
    this.root.addEventListener('pointerdown', () => this.press());
    this.root.addEventListener('touchend', e => e.preventDefault(), { passive: false });
    this.keys = new AnyPress(() => this.press(), released);
    document.body.append(this.root);
    document.body.classList.add('dreaming');
  }

  get time() { return this.t; }
  get covering() { return this.t < MORNING.room[0]; }
  get done() { return (this.skipped && !this.root.classList.contains('bright')) || this.t >= MORNING.end; }

  press() { this.skipped = true; }

  step(dt: number, built: boolean, ready: boolean) {
    this.root.classList.toggle('bright', !built);
    if (!built) return;
    const next = this.t + Math.min(MAX_STEP, Math.max(0, dt));
    if (!ready && next >= MORNING.room[0]) this.held += dt;
    this.t = ready || this.held > HOLD_MAX ? next : Math.min(next, MORNING.room[0]);
    this.skipLine.classList.toggle('on', morningFrame(this.t).hint);
  }

  render(renderer: THREE.WebGLRenderer, eye: THREE.PerspectiveCamera) {
    this.view.render(renderer, this.t, morningFrame(this.t, this.calm), innerWidth / innerHeight, eye, null);
  }

  close() {
    this.keys.close();
    this.view.dispose();
    this.root.remove();
    document.body.classList.remove('dreaming');
    document.body.classList.add('dreamt');
    setTimeout(() => document.body.classList.remove('dreamt'), 1000);
  }
}

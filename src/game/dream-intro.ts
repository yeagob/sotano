import type * as THREE from 'three';
import { DreamAudio } from '../audio/dream-audio';
import { isMuted, setMuted } from '../audio/mix';
import { audioContext, unlockAudio } from '../audio/sfx';
import { DreamClock, DreamStart, dreamFrame, DREAM, type DreamFrame } from '../content/dream-intro';
import { locale, t, type MessageKey } from '../i18n';
import { activeDevice } from '../input/input';
import { DreamBedroom } from '../render/dream-bedroom';
import { AnyPress } from './any-press';
import { dreamGate } from './dream-gate';
import { ScreenAwake } from './screen-awake';
import './dream-intro.css';

const quiet = () => isMuted('music') && isMuted('sfx');

export class DreamIntro {
  private readonly start = new DreamStart();
  private readonly clock = new DreamClock();
  private readonly audio: DreamAudio;
  private readonly view: DreamBedroom;
  private readonly root = document.createElement('div');
  private readonly line = document.createElement('p');
  private readonly gate = dreamGate();
  private readonly awake = new ScreenAwake();
  private readonly skipLine = document.createElement('p');
  private shown: MessageKey | null = null;
  private walkLine: MessageKey | null = null;
  private frame: DreamFrame;
  private readonly keys: AnyPress;
  skipped = false;
  done = false;
  private warmed = false;

  constructor(atlas: THREE.Texture, brightness: number, private readonly calm: boolean, released: () => void, readonly crown = false) {
    this.audio = new DreamAudio(locale(), crown);
    this.view = new DreamBedroom(atlas, brightness, calm);
    this.frame = dreamFrame(0, calm);
    const touch = activeDevice() === 'touch';
    this.root.id = 'dream';
    this.root.dataset.menu = '';
    this.line.className = 'line';
    this.line.setAttribute('role', 'status');
    this.gate.sound.addEventListener('pointerdown', e => {
      e.stopPropagation();
      this.start.wait();
      const mute = !quiet();
      setMuted('music', mute);
      setMuted('sfx', mute);
      this.showSound();
    });
    this.showSound();
    this.skipLine.className = 'skip';
    this.skipLine.textContent = t(touch ? 'dream.skip.touch' : 'dream.skip');
    this.root.append(this.line, this.gate.root, this.skipLine);
    this.root.addEventListener('pointerdown', () => this.press());
    this.root.addEventListener('pointerup', unlockAudio);
    this.root.addEventListener('touchend', e => { e.preventDefault(); unlockAudio(); }, { passive: false });
    this.awake.hold();
    this.keys = new AnyPress(() => this.press(), released);
    document.body.append(this.root);
    document.body.classList.add('dreaming');
    unlockAudio();
  }

  private showSound() {
    const off = quiet();
    this.gate.sound.classList.toggle('muted', off);
    this.gate.sound.setAttribute('aria-pressed', String(!off));
    this.gate.sound.setAttribute('aria-label', t(off ? 'sanctuary.sound.off' : 'sanctuary.sound.on'));
  }

  press() {
    unlockAudio();
    this.awake.hold();
    if (!this.start.armed) this.start.press();
    else if (this.start.running && this.frame.hint) this.skipped = true;
  }

  get time() { return this.clock.t; }
  get now() { return this.frame; }
  get walkDue() { return this.clock.t >= DREAM.walk; }

  say(line: MessageKey) {
    this.walkLine = line;
    this.audio.walk(line.slice(line.lastIndexOf('.') + 1));
  }

  hush() { this.walkLine = null; }

  get covering() { return this.frame.veil >= 1 && this.warmed; }

  step(dt: number, ready: boolean, upright: boolean): number {
    let gone = 0;
    this.audio.load();
    this.start.step(dt, audioContext()?.state === 'running' && upright, this.audio.loaded);
    if (this.start.running && !this.audio.stalled) {
      const behind = this.audio.behind(this.clock.t + dt);
      gone = this.clock.step(dt + (behind > 0.08 && behind < 1 ? behind : 0), ready);
      this.audio.step(this.clock.t);
    }
    this.frame = dreamFrame(this.clock.t, this.calm);
    const line = this.frame.mother ? 'dream.mother' : this.walkLine;
    if (line !== this.shown) {
      this.shown = line;
      if (line) this.line.textContent = t(line);
      this.line.classList.toggle('on', !!this.shown);
    }
    this.gate.root.classList.toggle('on', this.start.asking);
    this.skipLine.classList.toggle('on', this.start.running && this.frame.hint);
    return gone;
  }

  render(renderer: THREE.WebGLRenderer, drawn: boolean, eye: THREE.PerspectiveCamera, seat: THREE.Vector3 | null) {
    this.warmed ||= drawn;
    this.view.render(renderer, this.clock.t, this.frame, innerWidth / innerHeight, eye, seat);
  }

  close() {
    this.awake.release();
    if (this.done) {
      this.audio.finish(this.clock.t, this.audio.walk(this.crown ? 'crownWhere' : 'where'));
    } else this.audio.stop();
    this.keys.close();
    this.view.dispose();
    this.root.remove();
    document.body.classList.remove('dreaming');
    if (!this.done) return;
    document.body.classList.add('dreamt');
    setTimeout(() => document.body.classList.remove('dreamt'), 1000);
  }
}

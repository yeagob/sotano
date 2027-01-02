import * as THREE from 'three';
import { Sound } from './sound';
import { Sparks } from './sparks';
import { Hud } from './hud';
import script from './lines.json';

export type LineId = keyof typeof script;
export type ModeName = 'story' | 'zen' | 'planet';
export interface Mode {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  press(x: number, y: number): void;
  drag(x: number, y: number): void;
  lift(): void;
  key(code: string, down: boolean): void;
  tick(dt: number): void;
  tap?(name: string): void;
  close?(): void;
}
export interface Save { awake: boolean; light: number; sites: number; filled: number; skills: string[]; trees: number; seen: number; told: string[] }

const query = new URLSearchParams(location.search);
export const capture = query.has('capture');
export const lang: 'es' | 'en' = (query.get('lang') ?? navigator.language).startsWith('es') ? 'es' : 'en';
const SLICE = 0.04, KEY = 'nuez/2';

const fresh = (): Save => ({ awake: false, light: 0, sites: 1, filled: 0, skills: [], trees: 0, seen: 0, told: [] });
function load(): Save {
  if (capture || query.has('new')) return fresh();
  try { return { ...fresh(), ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return fresh(); }
}

export class Kit {
  T = 0;
  sound: Sound | null = null;
  live: AudioContext | null = null;
  speaking: { id: LineId; from: number; until: number } | null = null;
  readonly save = load();
  readonly hud = new Hud(lang);
  readonly sparks = new Sparks();
  readonly breath: Breath;
  go: (mode: ModeName) => void = () => undefined;
  private waiting: { test: () => boolean; go: () => void }[] = [];
  private clips = new Map<string, AudioBuffer>();
  private shapes = new Map<string, Float32Array>();
  private decoder = new OfflineAudioContext(1, 1, 44100);

  constructor() { this.breath = new Breath(this); }

  async load() { await Promise.all(Object.keys(script).map(id => this.voice(id))); }

  private async voice(id: string) {
    try {
      const clip = await this.decoder.decodeAudioData(await (await fetch(`./voice/${lang}/${id}.mp3`)).arrayBuffer());
      const d = clip.getChannelData(0), n = Math.floor(clip.sampleRate * SLICE), shape = new Float32Array(Math.ceil(d.length / n));
      let peak = 0.02;
      for (let i = 0; i < shape.length; i++) {
        let sum = 0;
        for (let k = i * n; k < Math.min(d.length, (i + 1) * n); k++) sum += d[k]! * d[k]!;
        shape[i] = Math.sqrt(sum / n);
        peak = Math.max(peak, shape[i]!);
      }
      this.clips.set(id, clip);
      this.shapes.set(id, shape.map(v => Math.min(1, v / peak * 1.25)));
    } catch { this.shapes.delete(id); }
  }

  get voices() { return this.clips; }

  hear() {
    if (this.sound) { if (this.live?.state === 'suspended') void this.live.resume(); return; }
    if (capture) {
      this.sound = new Sound(new OfflineAudioContext(2, 1, 44100), this.clips);
      this.sound.log = true;
    } else {
      this.live = new AudioContext();
      void this.live.resume();
      this.sound = new Sound(this.live, this.clips);
      void navigator.wakeLock?.request('screen').catch(() => undefined);
    }
  }
  now() { return capture ? this.T : (this.live?.currentTime ?? 0); }
  get audible() { return capture || this.live?.state === 'running'; }
  buzz(pattern: number | number[]) { if (!capture) navigator.vibrate?.(pattern); }
  keep() { if (!capture) try { localStorage.setItem(KEY, JSON.stringify(this.save)); } catch { return; } }

  until(test: () => boolean) { return new Promise<void>(go => this.waiting.push({ test, go })); }
  wait(s: number) { const end = this.T + s; return this.until(() => this.T >= end); }
  forget() { this.waiting = []; this.speaking = null; this.hud.say(''); }

  utter(id: LineId, shown = true) {
    const clip = this.clips.get(id), text = script[id][lang];
    this.speaking = { id, from: this.T, until: this.T + Math.max(clip?.duration ?? 0, shown ? 1.2 + text.length * 0.05 : 0.6) };
    if (this.audible) this.sound?.say(this.now(), id);
    if (shown) this.hud.say(text);
  }
  async say(id: LineId) {
    await this.until(() => !this.speaking && !this.breath.charge);
    this.utter(id);
    await this.until(() => this.speaking?.id !== id);
    await this.wait(0.3);
  }
  async once(id: LineId) {
    if (this.save.told.includes(id)) return;
    this.save.told.push(id);
    await this.say(id);
  }
  talkOf(who: string) {
    if (!this.speaking || script[this.speaking.id].who !== who) return 0;
    return this.shapes.get(this.speaking.id)?.[Math.floor((this.T - this.speaking.from) / SLICE)] ?? 0;
  }

  tick(dt: number) {
    this.T += dt;
    if (this.speaking && this.T >= this.speaking.until) { this.speaking = null; this.hud.say(''); }
    for (let i = this.waiting.length - 1; i >= 0; i--) if (this.waiting[i]?.test()) this.waiting.splice(i, 1)[0]!.go();
    this.sparks.update(dt);
    this.hud.update(dt, this.breath.charge, this.T);
    if (!capture && this.audible) this.sound?.advance(this.now());
  }
}

export class Breath {
  charge = 0;
  count = 0;
  held = 0;
  spoken = 3;
  out: (power: number, held: number) => void = () => undefined;
  private rest = 0;
  private pulse = 0;

  constructor(private kit: Kit) {}

  update(dt: number, want: boolean, span: number) {
    const { kit } = this;
    this.rest -= dt;
    if (!want) { if (this.charge > 0) this.release(); return; }
    if (this.rest > 0) return;
    if (this.charge === 0) {
      this.held = this.pulse = 0;
      kit.sound?.inhale(kit.now());
      kit.hud.word('in', span);
      if (this.spoken > 0 && !kit.speaking) kit.utter('in', false);
      kit.buzz(12);
    }
    const before = this.charge;
    this.charge = Math.min(1, this.charge + dt / span);
    this.pulse += dt;
    if (this.pulse > 0.45 && this.charge < 1) { this.pulse = 0; kit.buzz(4 + Math.round(10 * this.charge)); }
    if (this.charge === 1 && before < 1) { kit.sound?.ready(kit.now()); kit.buzz([10, 40, 10]); kit.hud.full(); }
    if (this.charge === 1 && (this.held += dt) > 2.2) { this.release(); this.rest = 1; }
  }

  release() {
    const power = this.charge, { kit } = this;
    this.charge = 0;
    if (power < 0.08) { kit.sound?.hold(kit.now()); kit.hud.word('', 0); return; }
    this.rest = 0.25;
    this.count++;
    kit.hud.word('out', 1.4 + 2.2 * power);
    if (this.spoken > 0) {
      this.spoken--;
      if (!kit.speaking || kit.speaking.id === 'in') kit.utter('out', false);
    }
    kit.buzz(Math.round(25 + 60 * power));
    this.out(power, this.held);
  }
}

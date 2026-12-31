import { DREAM } from '../content/dream-intro';
import { music } from './music';
import { audioContext, effectsOut } from './sfx';

export const SONG_GAIN = 1.6;
export const VOICE_GAIN = 0.8;
export const WALK_VOICE_GAIN = 1.2;
const WALK_BED = 0.5;
const DUCK = 0.4;
const SKIP_FADE = 0.6;

const base = () => `${import.meta.env?.BASE_URL ?? '/'}audio/intro/`;
const files = new Map<string, Promise<ArrayBuffer>>();
const decoded = new Map<string, AudioBuffer>();

function file(name: string): Promise<ArrayBuffer> {
  let p = files.get(name);
  if (!p) {
    p = fetch(`${base()}${name}`).then(r => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.arrayBuffer(); });
    p.catch(() => files.delete(name));
    files.set(name, p);
  }
  return p;
}

const names = (lang: string) => ({ song: 'requiem-cade-intro.mp3', mother: `${lang}/mother.mp3` });
const WALK_LINES = ['home', 'sit', 'crates', 'lap', 'walls', 'down', 'hole', 'practices', 'where'];
const CROWN_LINES = ['crownReal', 'crownHello', 'crownEgo', 'crownTree', 'crownHere', 'crownWhere'];
const SONG_TAIL = 7;

interface Track { name: string; at: number; until: number; out: () => AudioNode | null; song: boolean; started: boolean }

export class DreamAudio {
  private readonly playing: { src: AudioBufferSourceNode; gain: GainNode }[] = [];
  private readonly tracks: Track[];
  private closed = false;
  private songFrom = 0;

  private readonly spoken: string[];
  private song: GainNode | null = null;
  private bed = SONG_GAIN;

  constructor(lang: string, crown = false) {
    this.spoken = (crown ? CROWN_LINES : WALK_LINES).map(line => `${lang}/${line}.mp3`);
    const n = names(lang);
    const voices = () => effectsOut();
    this.tracks = [
      { name: n.song, at: 0, until: DREAM.song, out: () => music.output(), song: true, started: false },
      { name: n.mother, at: DREAM.mother, until: DREAM.mother + 1, out: voices, song: false, started: false },
    ];
    music.dreamStart();
  }

  load() {
    const ctx = audioContext();
    if (ctx) for (const name of [...this.tracks.map(track => track.name), ...this.spoken]) if (!decoded.has(name)) this.decode(ctx, name);
  }

  get loaded() { return this.tracks.every(track => decoded.has(track.name)); }
  get stalled() { return this.tracks[0]!.started && audioContext()?.state !== 'running'; }

  behind(t: number) {
    const ctx = audioContext();
    return ctx && this.tracks[0]!.started ? ctx.currentTime - this.songFrom - t : 0;
  }

  step(t: number) {
    const ctx = audioContext();
    if (!ctx || ctx.state !== 'running') return;
    for (const track of this.tracks) {
      if (track.started || t >= track.until) continue;
      const buffer = decoded.get(track.name);
      if (!buffer || t < track.at) continue;
      const out = track.out();
      if (!out) continue;
      track.started = true;
      this.play(ctx, buffer, t, track, out);
    }
  }

  private readonly decoding = new Set<string>();
  private decode(ctx: AudioContext, name: string) {
    if (this.decoding.has(name)) return;
    this.decoding.add(name);
    void file(name).then(b => ctx.decodeAudioData(b.slice(0))).then(b => { decoded.set(name, b); }).catch(() => {});
  }

  private play(ctx: AudioContext, buffer: AudioBuffer, t: number, track: Track, out: AudioNode) {
    const offset = t - track.at;
    if (offset >= buffer.duration) return;
    const src = ctx.createBufferSource(), gain = ctx.createGain();
    src.buffer = buffer;
    const now = ctx.currentTime, level = track.song ? SONG_GAIN : VOICE_GAIN;
    gain.gain.setValueAtTime(offset > 0.05 ? 0 : level, now);
    if (offset > 0.05) gain.gain.linearRampToValueAtTime(level, now + 0.2);
    src.connect(gain).connect(out);
    src.start(now, offset);
    if (track.song) { this.songFrom = now - offset; this.song = gain; }
    else this.duck(ctx, buffer.duration - offset);
    src.onended = () => { src.disconnect(); gain.disconnect(); };
    this.playing.push({ src, gain });
  }

  private ease(to: number, at: number, over: number) {
    this.song!.gain.setTargetAtTime(to, at, over / 3);
  }

  private duck(ctx: AudioContext, seconds: number) {
    if (!this.song) return;
    const now = ctx.currentTime;
    this.song.gain.cancelScheduledValues(now);
    this.ease(this.bed * DUCK, now, 0.25);
    this.ease(this.bed, now + seconds + 0.2, 0.8);
  }

  walk(line: string): number {
    const ctx = audioContext(), out = effectsOut(), buffer = decoded.get(this.spoken.find(name => name.endsWith(`/${line}.mp3`)) ?? '');
    this.bed = SONG_GAIN * WALK_BED;
    if (!ctx || !out || !buffer) return 0;
    const src = ctx.createBufferSource(), gain = ctx.createGain();
    src.buffer = buffer;
    gain.gain.value = WALK_VOICE_GAIN;
    src.connect(gain).connect(out);
    src.start();
    src.onended = () => { src.disconnect(); gain.disconnect(); };
    this.playing.push({ src, gain });
    this.duck(ctx, buffer.duration);
    return buffer.duration;
  }

  finish(t: number, voice = 0) {
    if (this.closed) return;
    this.closed = true;
    const rest = this.tracks[0]!.started ? Math.max(0, DREAM.song - t) : 0, left = Math.min(rest, SONG_TAIL), ctx = audioContext();
    if (rest > left && ctx && this.song) {
      const now = ctx.currentTime, gain = this.song.gain;
      gain.cancelScheduledValues(now);
      gain.setTargetAtTime(this.bed * DUCK, now, 0.1);
      gain.setValueAtTime(this.bed * DUCK, now + voice);
      gain.linearRampToValueAtTime(0, now + left);
      this.playing.find(p => p.gain === this.song)?.src.stop(now + left + 0.05);
    }
    setTimeout(() => music.dreamEnd(), Math.max(left, voice + 0.3) * 1000);
  }

  stop() {
    this.closed = true;
    const ctx = audioContext();
    for (const { src, gain } of this.playing.splice(0)) {
      if (!ctx) continue;
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(0, now + SKIP_FADE);
      try { src.stop(now + SKIP_FADE + 0.05); } catch { continue; }
    }
    setTimeout(() => music.dreamEnd(), this.tracks[0]!.started ? SKIP_FADE * 1000 + 100 : 0);
  }
}

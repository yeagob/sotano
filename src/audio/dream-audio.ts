import { DREAM } from '../content/dream-intro';
import { music } from './music';
import { audioContext, effectsOut } from './sfx';

export const SONG_GAIN = 1.6;
export const VOICE_GAIN = 0.8;
const DUCK = 0.5;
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

const names = (lang: string) => ({ song: 'requiem-cade-intro.mp3', mother: `${lang}/mother.mp3`, child: `${lang}/child.mp3` });

interface Track { name: string; at: number; until: number; out: () => AudioNode | null; song: boolean; started: boolean }

export class DreamAudio {
  private readonly playing: { src: AudioBufferSourceNode; gain: GainNode }[] = [];
  private readonly tracks: Track[];
  private closed = false;
  private songFrom = 0;

  constructor(lang: string) {
    const n = names(lang);
    const voices = () => effectsOut();
    this.tracks = [
      { name: n.song, at: 0, until: DREAM.song, out: () => music.output(), song: true, started: false },
      { name: n.mother, at: DREAM.mother, until: DREAM.mother + 1, out: voices, song: false, started: false },
      { name: n.child, at: DREAM.child, until: DREAM.child + 1, out: voices, song: false, started: false },
    ];
    music.dreamStart();
  }

  load() {
    const ctx = audioContext();
    if (ctx) for (const track of this.tracks) if (!decoded.has(track.name)) this.decode(ctx, track.name);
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
    if (track.song) {
      for (const at of [DREAM.mother, DREAM.child]) {
        const from = now + at - t;
        if (from < now + 0.2) continue;
        gain.gain.setValueAtTime(level, from - 0.15);
        gain.gain.linearRampToValueAtTime(level * DUCK, from + 0.1);
        gain.gain.setValueAtTime(level * DUCK, from + 1.5);
        gain.gain.linearRampToValueAtTime(level, from + 2);
      }
    }
    src.connect(gain).connect(out);
    src.start(now, offset);
    if (track.song) this.songFrom = now - offset;
    src.onended = () => { src.disconnect(); gain.disconnect(); };
    this.playing.push({ src, gain });
  }

  finish(t: number) {
    if (this.closed) return;
    this.closed = true;
    const left = this.tracks[0]!.started ? Math.max(0, DREAM.song - t) : 0;
    setTimeout(() => music.dreamEnd(), left * 1000);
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

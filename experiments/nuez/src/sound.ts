export type Player = 'mossling' | 'chirper' | 'huddler' | 'bubbler' | 'leafling' | 'star-mite' | 'inertia' | 'cinderwalker';

const BEAT = 60 / 76;
const MOODS = [
  [[38, 57, 62, 66], [35, 59, 62, 66], [43, 59, 62, 67], [33, 57, 64, 69]],
  [[35, 59, 62, 66], [43, 59, 62, 69], [38, 57, 64, 66], [40, 59, 64, 66]],
  [[43, 59, 62, 66], [38, 57, 62, 69], [40, 59, 62, 67], [33, 57, 62, 64]],
  [[35, 57, 62, 66], [40, 59, 64, 69], [43, 57, 62, 66], [38, 57, 62, 64]],
] as const;
const PENTA = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88, 90];
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

export interface Call { at: number; name: string; args: unknown[] }

export class Sound {
  private master: GainNode;
  private music: GainNode;
  private tone: BiquadFilterNode;
  private haze: BiquadFilterNode;
  private gale: GainNode;
  private room: ConvolverNode;
  private words: GainNode;
  private noise: AudioBuffer;
  private seed = 12345;
  private band = new Set<Player>();
  private beats = 0;
  private started = -1;
  private full = 0;
  private key = 0;
  private inhaling: { stop(at: number): void } | null = null;
  readonly calls: Call[] = [];
  log = false;

  constructor(private ctx: BaseAudioContext, readonly clips: ReadonlyMap<string, AudioBuffer>) {
    const c = ctx;
    this.master = c.createGain();
    this.master.gain.value = 0.9;
    const limit = c.createDynamicsCompressor();
    limit.threshold.value = -8; limit.ratio.value = 8; limit.attack.value = 0.004; limit.release.value = 0.2;
    this.master.connect(limit).connect(c.destination);
    this.music = c.createGain();
    this.music.gain.value = 0.8;
    this.tone = c.createBiquadFilter();
    this.tone.type = 'lowpass';
    this.tone.frequency.value = 1500;
    this.haze = c.createBiquadFilter();
    this.haze.type = 'lowpass';
    this.haze.frequency.value = 9000;
    this.music.connect(this.tone).connect(this.haze).connect(this.master);
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = this.rnd() * 2 - 1;
    const tail = c.createBuffer(2, Math.floor(c.sampleRate * 2.6), c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const t = tail.getChannelData(ch);
      let low = 0;
      for (let i = 0; i < t.length; i++) { low += ((this.rnd() * 2 - 1) - low) * 0.42; t[i] = low * (1 - i / t.length) ** 2.6 * 0.55; }
    }
    const gust = c.createBufferSource(), sieve = c.createBiquadFilter();
    gust.buffer = this.noise; gust.loop = true;
    sieve.type = 'bandpass'; sieve.frequency.value = 420; sieve.Q.value = 0.6;
    this.gale = c.createGain();
    this.gale.gain.value = 0;
    gust.connect(sieve).connect(this.gale).connect(this.master);
    gust.start();
    this.room = c.createConvolver();
    this.room.buffer = tail;
    const wet = c.createGain();
    wet.gain.value = 0.55;
    this.room.connect(wet).connect(this.master);
    this.words = c.createGain();
    this.words.gain.value = 1.5;
    this.words.connect(this.master);
    const send = c.createGain();
    send.gain.value = 0.1;
    this.words.connect(send).connect(this.room);
  }

  private rnd() {
    this.seed = (this.seed + 0x6d2b79f5) >>> 0;
    let t = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  private note(at: number, f: number, span: number, level: number, o: { type?: OscillatorType; attack?: number; to?: number; wet?: number; out?: AudioNode; detune?: number; cut?: number } = {}) {
    const c = this.ctx, osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type ?? 'sine';
    osc.frequency.setValueAtTime(f, at);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, at + span * 0.8);
    osc.detune.value = o.detune ?? 0;
    const a = o.attack ?? 0.005;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level, at + a);
    g.gain.exponentialRampToValueAtTime(Math.max(1e-4, level * 0.002), at + Math.max(a + 0.02, span));
    let tail: AudioNode = g;
    if (o.cut) { const f2 = c.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = o.cut; g.connect(f2); tail = f2; }
    osc.connect(g);
    tail.connect(o.out ?? this.music);
    if (o.wet) { const s = c.createGain(); s.gain.value = o.wet; tail.connect(s).connect(this.room); }
    osc.start(at);
    osc.stop(at + span + 0.05);
  }

  private air(at: number, span: number, from: number, to: number, level: number, attack: number, q = 1.2, out: AudioNode = this.master) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; s.loop = true;
    f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(from, at);
    f.frequency.exponentialRampToValueAtTime(to, at + span);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level, at + attack);
    g.gain.exponentialRampToValueAtTime(1e-4, at + span);
    s.connect(f).connect(g).connect(out);
    s.start(at, this.rnd());
    s.stop(at + span + 0.05);
    return { stop: (t: number) => { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.06); s.stop(t + 0.5); } };
  }

  private kalimba(at: number, m: number, level: number, out?: AudioNode) {
    const f = hz(m);
    this.note(at, f, 1.5, level, { wet: 0.35, out });
    this.note(at, f * 2.76, 0.35, level * 0.22, { out });
    this.note(at, f * 5.4, 0.09, level * 0.14, { out });
  }

  private voice(at: number, m: number, span: number, level: number, vowel: [number, number], attack = 0.35) {
    const c = this.ctx, g = c.createGain(), mix = c.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level, at + attack);
    g.gain.setValueAtTime(level, at + Math.max(attack, span - 0.5));
    g.gain.linearRampToValueAtTime(0, at + span);
    for (const [f, k] of [[vowel[0], 1], [vowel[1], 0.5]] as const) {
      const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 5;
      const v = c.createGain(); v.gain.value = k;
      mix.connect(b).connect(v).connect(g);
    }
    const body = c.createBiquadFilter(); body.type = 'lowpass'; body.frequency.value = 480;
    const bv = c.createGain(); bv.gain.value = 0.35;
    mix.connect(body).connect(bv).connect(g);
    for (const d of [-9, 0, 8]) {
      const o = c.createOscillator(), vib = c.createOscillator(), vg = c.createGain();
      o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = d;
      vib.frequency.value = 4.6 + d * 0.03; vg.gain.value = 9;
      vib.connect(vg).connect(o.detune);
      o.connect(mix);
      o.start(at); o.stop(at + span + 0.05); vib.start(at); vib.stop(at + span + 0.05);
    }
    g.connect(this.music);
    const s = c.createGain(); s.gain.value = 0.7;
    g.connect(s).connect(this.room);
  }

  private pad(at: number, chord: readonly number[], level: number) {
    const span = BEAT * 4 + 1.4;
    for (const [i, m] of chord.entries()) for (const d of [-6, 6]) {
      this.note(at, hz(i ? m : m + 12), span, level / (i ? 2.4 : 1.6), { type: 'triangle', attack: 1.3, detune: d, wet: 0.5, cut: 900 });
    }
  }

  begin(at: number) { this.keep(at, 'begin', []); this.started = at + 0.1; }
  join(at: number, p: Player) { this.keep(at, 'join', [p]); this.band.add(p); this.solo(at, p); }
  swell(at: number, v: number) { this.keep(at, 'swell', [v]); this.full = v; this.tone.frequency.setTargetAtTime(1500 + 7000 * v, at, 2.5); }

  advance(now: number) {
    if (this.started < 0) return;
    while (this.started + this.beats * BEAT < now + 0.35) {
      const b = this.beats++, at = this.started + b * BEAT, chord = MOODS[this.key]![Math.floor(b / 4) % 4]!, k = b % 4, bar = Math.floor(b / 4);
      if (k === 0) this.pad(at, chord, 0.05 + 0.035 * this.full);
      if (k === 0 && !this.band.size && bar % 2 === 0) this.kalimba(at + BEAT * 2, PENTA[[3, 1, 4, 0][(bar >> 1) % 4]!]!, 0.055);
      if (this.band.has('mossling') && k % 2 === 0) this.note(at, hz(chord[0]), 0.75, 0.26, { type: 'triangle', cut: 420, to: hz(chord[0]) * 0.995 });
      if (this.band.has('chirper')) for (const o of k === 3 ? [0.5, 0.75] : [0.5]) this.chirp(at + o * BEAT, 0.034);
      if (this.band.has('huddler')) for (const [i, o] of [0, 0.5].entries()) this.marimba(at + o * BEAT, chord[1 + ((b * 2 + i) % 3)]!, 0.1);
      if (this.band.has('bubbler') && (k === 1 || k === 3)) this.bubble(at + (k === 3 ? BEAT * 0.5 : 0), 0.085, bar + k);
      if (this.band.has('leafling')) {
        const tune = [4, -1, 5, 6, -1, 4, 3, -1, 1, -1, 3, 4, -1, 3, 0, -1][b % 16]!;
        if (tune >= 0) this.kalimba(at, PENTA[tune + 2]!, 0.1);
        if (b % 4 === 2 && tune >= 0) this.kalimba(at + BEAT / 2, PENTA[tune + 1]!, 0.06);
      }
      if (this.band.has('star-mite') && k === 2) for (let i = 0; i < 3; i++) this.bell(at + i * BEAT / 3, PENTA[7 + ((bar * 2 + i) % 5)]! + 12, 0.026);
      if (this.band.has('inertia') && k === 0) { this.voice(at, chord[0] + 12, BEAT * 4, 0.10, [430, 820]); this.voice(at, chord[1], BEAT * 4, 0.055, [520, 980]); }
      if (this.full > 0.5 && k === 0) { this.voice(at, chord[2] + 12, BEAT * 4, 0.045, [760, 1250]); this.voice(at, chord[3] + 12, BEAT * 4, 0.04, [760, 1250]); }
    }
  }

  private chirp(at: number, level: number) { for (let i = 0; i < 3; i++) this.note(at + i * 0.028, 3520 + i * 90, 0.03, level, { type: 'square', cut: 5200 }); this.air(at, 0.06, 6000, 7500, level * 1.5, 0.003, 0.8, this.music); }
  private marimba(at: number, m: number, level: number) { this.note(at, hz(m), 0.5, level, { wet: 0.15 }); this.note(at, hz(m) * 4, 0.1, level * 0.25); }
  private bubble(at: number, level: number, i = 0) { const f = hz(PENTA[i % 5]!); this.note(at, f * 0.7, 0.16, level, { to: f * 1.5, wet: 0.3 }); this.note(at + 0.11, f, 0.12, level * 0.6, { to: f * 1.9 }); }
  private bell(at: number, m: number, level: number) { const f = hz(m); this.note(at, f, 1.8, level, { wet: 0.7 }); this.note(at, f * 2.41, 0.9, level * 0.35, { wet: 0.4 }); }

  private solo(at: number, p: Player) {
    const t = at + 0.25;
    if (p === 'mossling') [50, 54, 57, 62].forEach((m, i) => this.voice(t + i * 0.19, m, 0.5, 0.2, [420, 900], 0.05));
    if (p === 'chirper') [0, 0.16, 0.32, 0.4, 0.48].forEach(o => this.chirp(t + o, 0.09));
    if (p === 'huddler') [62, 66, 69, 74, 69, 74].forEach((m, i) => this.marimba(t + i * 0.13, m, 0.2));
    if (p === 'bubbler') [0, 2, 4, 1, 3].forEach((m, i) => this.bubble(t + i * 0.17, 0.17, m));
    if (p === 'leafling' || p === 'cinderwalker') [4, 5, 7, 8, 10].forEach((m, i) => this.kalimba(t + i * 0.12, PENTA[m]!, 0.19));
    if (p === 'star-mite') [7, 8, 10, 12].forEach((m, i) => this.bell(t + i * 0.1, PENTA[m]! + 12, 0.07));
    if (p === 'inertia') [38, 45, 50, 54].forEach((m, i) => this.voice(t + i * 0.35, m, 2.6 - i * 0.3, 0.2, [400, 800], 0.3));
  }

  spark(at: number) { this.keep(at, 'spark', []); [0, 3, 5, 8].forEach((n, i) => this.kalimba(at + i * 0.07, PENTA[n]!, 0.14, this.master)); }
  inhale(at: number) {
    this.keep(at, 'inhale', []);
    this.inhaling?.stop(at);
    this.inhaling = this.air(at, 3.4, 320, 1900, 0.15, 2.4, 0.9);
    this.tone.frequency.setTargetAtTime(600, at, 0.9);
  }
  hold(at: number) { this.keep(at, 'hold', []); this.inhaling?.stop(at); this.inhaling = null; this.tone.frequency.setTargetAtTime(1500 + 7000 * this.full, at, 0.25); }
  veil(at: number, glow: number) { this.keep(at, 'veil', [glow]); this.haze.frequency.setTargetAtTime(260 + 9000 * glow ** 1.6, at, 0.5); }
  wind(at: number, v: number) { this.keep(at, 'wind', [v]); this.gale.gain.setTargetAtTime(v * 0.14, at, 0.4); }
  mood(at: number, k: number) { this.keep(at, 'mood', [k]); this.key = k % MOODS.length; }
  seat(at: number, p: Player) { this.keep(at, 'seat', [p]); this.band.add(p); }
  leave(at: number, p: Player) { this.keep(at, 'leave', [p]); this.band.delete(p); }
  glint(at: number, k: number) { this.keep(at, 'glint', [k]); this.bell(at, PENTA[k % PENTA.length]! + 12 * Math.floor(k / PENTA.length), 0.035); }
  echo(at: number, k: number, power: number) { this.keep(at, 'echo', [k, power]); this.kalimba(at, PENTA[(k * 2 + 3) % 10]!, 0.05 + 0.05 * power, this.master); this.air(at, 0.7, 1100, 300, 0.05 * power, 0.03, 0.8); }
  bloom(at: number) { this.keep(at, 'bloom', []); [62, 66, 69, 74, 78, 81].forEach((m, i) => { this.voice(at + i * 0.09, m, 3 - i * 0.2, 0.07, [640, 1120], 0.3); this.bell(at + 0.2 + i * 0.1, m + 12, 0.04); }); }
  ready(at: number) { this.keep(at, 'ready', []); this.bell(at, 86, 0.06); this.bell(at + 0.08, 90, 0.05); }
  exhale(at: number, power: number, chorus: number) {
    this.keep(at, 'exhale', [power, chorus]);
    this.inhaling?.stop(at);
    this.inhaling = null;
    this.tone.frequency.setTargetAtTime(1500 + 7000 * this.full, at, 0.25);
    this.air(at, 0.9 + power * 1.3, 1500, 260, 0.14 + power * 0.16, 0.03, 0.7);
    const n = 3 + Math.round(power * 7);
    for (let i = 0; i < n; i++) this.kalimba(at + 0.05 + i * 0.065, PENTA[i]!, 0.1 + power * 0.05, this.master);
    if (power > 0.5) this.note(at, 78, 1.1, 0.4 * power, { to: 42, out: this.master });
    for (let i = 0; i < Math.min(4, chorus); i++) this.voice(at + 0.08, [57, 62, 66, 69][i]!, 1.6 + power, 0.07, [600, 1050], 0.08);
  }
  petal(at: number, k: number) { this.keep(at, 'petal', [k]); this.kalimba(at, PENTA[3 + k]!, 0.055, this.master); }
  step(at: number) { this.keep(at, 'step', []); this.air(at, 0.07, 520, 300, 0.05, 0.004, 1.5); }
  boing(at: number) { this.keep(at, 'boing', []); this.note(at, 170, 0.55, 0.3, { to: 640, out: this.master, wet: 0.2 }); this.note(at + 0.02, 340, 0.4, 0.1, { type: 'triangle', to: 1200, out: this.master }); }
  land(at: number) { this.keep(at, 'land', []); this.note(at, 120, 0.16, 0.24, { to: 55, out: this.master }); }
  grow(at: number) { this.keep(at, 'grow', []); for (let i = 0; i < 12; i++) { this.marimba(at + i * 0.11, PENTA[i % 10]! - 12, 0.16); this.air(at + i * 0.11, 0.09, 420, 240, 0.09, 0.004, 2); } }
  growl(at: number) { this.keep(at, 'growl', []); this.voice(at, 29, 1.5, 0.3, [260, 540], 0.15); this.air(at, 1.4, 180, 110, 0.3, 0.2, 0.8); }
  calm(at: number, k: number) { this.keep(at, 'calm', [k]); this.voice(at, 38 + k * 4, 1.6, 0.26, [360, 720], 0.2); }
  sunrise(at: number) {
    this.keep(at, 'sunrise', []);
    [38, 50, 57, 62, 66, 69, 74].forEach((m, i) => this.voice(at + i * 0.45, m, 8 - i * 0.45, 0.10, [640, 1120], 1.2));
    for (let i = 0; i < 26; i++) this.bell(at + 1.2 + i * 0.16, PENTA[i % PENTA.length]! + 12 * (i % 3 === 0 ? 1 : 0), 0.045);
  }
  say(at: number, id: string) {
    this.keep(at, 'say', [id]);
    const clip = this.clips.get(id);
    if (!clip) return;
    const s = this.ctx.createBufferSource();
    s.buffer = clip;
    s.connect(this.words);
    s.start(at);
    this.music.gain.setTargetAtTime(0.42, at, 0.15);
    this.music.gain.setTargetAtTime(0.8, at + clip.duration, 0.5);
  }
  hush(at: number, on: boolean) { this.keep(at, 'hush', [on]); this.master.gain.setTargetAtTime(on ? 0 : 0.9, at, 0.1); }

  private keep(at: number, name: string, args: unknown[]) { if (this.log) this.calls.push({ at, name, args }); }
}

export async function replay(calls: readonly Call[], clips: ReadonlyMap<string, AudioBuffer>, seconds: number) {
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * 44100), 44100), sound = new Sound(ctx, clips);
  let i = 0;
  const feed = (t: number) => {
    while (i < calls.length && calls[i]!.at < t + 0.1) {
      const c = calls[i++]!;
      (sound as unknown as Record<string, (at: number, ...a: unknown[]) => void>)[c.name]!(Math.max(c.at, t), ...c.args);
    }
    sound.advance(t);
  };
  feed(0);
  for (let t = 0.1; t < seconds - 0.1; t += 0.1) void ctx.suspend(t).then(() => { feed(t); void ctx.resume(); });
  return ctx.startRendering();
}

// A small offline stand-in for WebAudio, enough to render the effects of src/audio/sfx.ts in node and measure them:
// oscillators, buffer sources, gains, biquad filters (the spec's formulas: Q in dB for low- and high-pass), stereo and 3D
// panners (passed through, so a placed sound is heard as at its reference distance) and AudioParam automation (set, linear,
// exponential, target, cancel). It renders what reaches the master gain, before the master's level, as the audit does.
// Approximate (naive waveforms, no panning law), so its numbers compare sounds with each other, not with a browser.

type Ev = { kind: 'set' | 'lin' | 'exp' | 'target'; time: number; value: number; tc?: number };

export class FakeParam {
  events: Ev[] = [];
  constructor(public value: number) {}
  setValueAtTime(value: number, time: number) { this.add({ kind: 'set', time, value }); return this; }
  linearRampToValueAtTime(value: number, time: number) { this.add({ kind: 'lin', time, value }); return this; }
  exponentialRampToValueAtTime(value: number, time: number) { this.add({ kind: 'exp', time, value }); return this; }
  setTargetAtTime(value: number, time: number, tc: number) { this.add({ kind: 'target', time, value, tc }); return this; }
  cancelScheduledValues(time: number) { this.events = this.events.filter(e => e.time < time); return this; }
  private add(e: Ev) { this.events.push(e); this.events.sort((a, b) => a.time - b.time); }
  at(t: number): number {
    let v = this.value, pt = 0;
    const ev = this.events;
    for (let i = 0; i < ev.length; i++) {
      const e = ev[i];
      if (e.kind === 'lin' || e.kind === 'exp') {
        if (t < e.time) {
          if (t < pt) return v;
          const k = (t - pt) / Math.max(1e-9, e.time - pt);
          if (e.kind === 'lin') return v + (e.value - v) * k;
          if (v <= 0 || e.value <= 0 || v * e.value <= 0) return v;
          return v * Math.pow(e.value / v, k);
        }
        v = e.value; pt = e.time;
      } else {
        if (t < e.time) return v;
        if (e.kind === 'set') { v = e.value; pt = e.time; continue; }
        const end = i + 1 < ev.length ? Math.min(t, ev[i + 1].time) : t;
        v = e.value + (v - e.value) * Math.exp(-(end - e.time) / (e.tc ?? 1));
        pt = end;
        if (end === t) return v;
      }
    }
    return v;
  }
}

export abstract class FakeNode {
  outs: FakeNode[] = [];
  constructor(readonly ctx: FakeContext) { ctx.nodes.push(this); }
  connect<T extends FakeNode>(d: T): T { this.outs.push(d); return d; }
  disconnect() { this.outs = []; }
  /** One sample: what goes out for the summed input `x` at time `t`. */
  abstract process(x: number, t: number): number;
}

class Gain extends FakeNode { gain = new FakeParam(1); process(x: number, t: number) { return x * this.gain.at(t); } }
class Pass extends FakeNode {
  pan = new FakeParam(0); positionX = { value: 0 }; positionY = { value: 0 }; positionZ = { value: 0 };
  panningModel = ''; distanceModel = ''; refDistance = 1; rolloffFactor = 1; maxDistance = 1;
  setPosition() {}
  process(x: number) { return x; }
}
class Delay extends FakeNode { delayTime = new FakeParam(0); process() { return 0; } }

class Biquad extends FakeNode {
  type: BiquadFilterType = 'lowpass';
  frequency = new FakeParam(350); Q = new FakeParam(1);
  private x1 = 0; private x2 = 0; private y1 = 0; private y2 = 0;
  private key = ''; private c = [1, 0, 0, 0, 0];
  private coeffs(t: number) {
    const sr = this.ctx.sampleRate, f = Math.min(this.frequency.at(t), sr / 2 * 0.999), q = this.Q.at(t);
    const key = `${this.type}|${f}|${q}`;
    if (key === this.key) return this.c;
    this.key = key;
    const w = 2 * Math.PI * Math.max(1, f) / sr, cs = Math.cos(w), sn = Math.sin(w);
    let b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;
    if (this.type === 'bandpass') {
      const al = sn / (2 * Math.max(1e-4, q));
      b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al;
    } else {
      const al = sn / (2 * Math.pow(10, q / 20));
      if (this.type === 'highpass') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = (1 + cs) / 2; }
      else { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = (1 - cs) / 2; }
      a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al;
    }
    this.c = [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
    return this.c;
  }
  process(x: number, t: number) {
    const [b0, b1, b2, a1, a2] = this.coeffs(t);
    const y = b0 * x + b1 * this.x1 + b2 * this.x2 - a1 * this.y1 - a2 * this.y2;
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y;
    return y;
  }
}

abstract class Source extends FakeNode {
  t0 = Infinity; t1 = Infinity;
  start(t = 0, _offset = 0) { this.t0 = t; }
  stop(t = 0) { this.t1 = t; }
  abstract sample(t: number): number;
  process(_x: number, t: number) { return t >= this.t0 && t < this.t1 ? this.sample(t) : 0; }
}

class Osc extends Source {
  type: OscillatorType = 'sine';
  frequency = new FakeParam(440);
  private ph = 0; private last = -1;
  sample(t: number) {
    const dt = this.last < 0 ? 0 : t - this.last;
    this.last = t;
    this.ph = (this.ph + this.frequency.at(t) * dt) % 1;
    const p = this.ph;
    switch (this.type) {
      case 'square': return p < 0.5 ? 1 : -1;
      case 'sawtooth': return 2 * p - 1;
      case 'triangle': return p < 0.25 ? 4 * p : p < 0.75 ? 2 - 4 * p : 4 * p - 4;
      default: return Math.sin(2 * Math.PI * p);
    }
  }
}

class BufSrc extends Source {
  buffer: FakeBuffer | null = null; loop = false; offset = 0;
  playbackRate = new FakeParam(1);
  start(t = 0, offset = 0) { this.t0 = t; this.offset = offset; }
  sample(t: number) {
    const b = this.buffer;
    if (!b) return 0;
    let i = Math.floor(((t - this.t0) * this.playbackRate.at(t) + this.offset) * b.sampleRate);
    if (this.loop) i %= b.length; else if (i >= b.length) return 0;
    return b.data[i];
  }
}

export class FakeBuffer {
  data: Float32Array;
  constructor(readonly numberOfChannels: number, readonly length: number, readonly sampleRate: number) { this.data = new Float32Array(length); }
  get duration() { return this.length / this.sampleRate; }
  getChannelData() { return this.data; }
}

export class FakeContext {
  sampleRate = 48000;
  currentTime = 0;
  state: AudioContextState = 'running';
  nodes: FakeNode[] = [];
  destination: FakeNode;
  listener = { positionX: { value: 0 }, positionY: { value: 0 }, positionZ: { value: 0 }, forwardX: { value: 0 }, forwardY: { value: 0 }, forwardZ: { value: 0 }, upX: { value: 0 }, upY: { value: 0 }, upZ: { value: 0 }, setPosition() {}, setOrientation() {} };
  constructor() { this.destination = new Pass(this); }
  createGain() { return new Gain(this); }
  createOscillator() { return new Osc(this); }
  createBiquadFilter() { return new Biquad(this); }
  createBufferSource() { return new BufSrc(this); }
  createStereoPanner() { return new Pass(this); }
  createPanner() { return new Pass(this); }
  createDelay() { return new Delay(this); }
  createBuffer(ch: number, len: number, sr: number) { return new FakeBuffer(ch, len, sr); }
  resume() { this.state = 'running'; return Promise.resolve(); }
  suspend() { this.state = 'suspended'; return Promise.resolve(); }
}

/** Renders every source created since `mark` (an index into ctx.nodes) into `sink` (the master), for `seconds`. */
export function renderInto(ctx: FakeContext, sink: FakeNode, mark: number, seconds: number): Float32Array {
  const fresh = new Set(ctx.nodes.slice(mark));
  // the nodes on a path from a fresh source to the sink, in order (the graph from one cue is a tree toward the master)
  const order: FakeNode[] = [];
  const seen = new Set<FakeNode>();
  const reaches = (n: FakeNode): boolean => n === sink || n.outs.some(reaches);
  const visit = (n: FakeNode) => {
    if (seen.has(n) || n === sink) return;
    seen.add(n);
    for (const o of n.outs) visit(o);
    order.unshift(n);
  };
  for (const n of fresh) if (n instanceof Source && reaches(n)) visit(n);
  const sr = ctx.sampleRate, len = Math.ceil(seconds * sr), out = new Float32Array(len);
  const acc = new Map<FakeNode, number>();
  for (let i = 0; i < len; i++) {
    const t = ctx.currentTime + i / sr;
    acc.clear();
    let sum = 0;
    for (const n of order) {
      const y = n.process(acc.get(n) ?? 0, t);
      for (const o of n.outs) {
        if (o === sink) sum += y;
        else if (seen.has(o)) acc.set(o, (acc.get(o) ?? 0) + y);
      }
    }
    out[i] = sum;
  }
  return out;
}

/** Peak and RMS in dBFS; the RMS is over the span the sound is heard (above -60 dB of its peak). */
export function measure(buf: Float32Array): { peak: number; rms: number; length: number } {
  let peak = 0;
  for (const v of buf) peak = Math.max(peak, Math.abs(v));
  if (peak === 0) return { peak: -Infinity, rms: -Infinity, length: 0 };
  let a = 0, b = buf.length - 1;
  while (Math.abs(buf[a]) < peak * 1e-3) a++;
  while (Math.abs(buf[b]) < peak * 1e-3) b--;
  let s = 0;
  for (let i = a; i <= b; i++) s += buf[i] * buf[i];
  const db = (x: number) => Math.round(200 * Math.log10(x)) / 10;
  return { peak: db(peak), rms: db(Math.sqrt(s / (b - a + 1))), length: (b - a + 1) / 48000 };
}

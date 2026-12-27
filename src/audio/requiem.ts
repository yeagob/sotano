import { REQUIEM_BLOCKS, requiemFileSeconds } from '../content/music/requiem';
import { SongChain, type ChainOutput, type ChainVoice, type SongMode } from './song-chain';

const KEEP = 3;
const RETRY_S = 5;
const ENCODER_DELAY_SAMPLES = 1105;
const SOURCE_RATE = 44100;

export const requiemLead = (decodedSeconds: number, index: number): number =>
  decodedSeconds - requiemFileSeconds(index) > 0.02 ? ENCODER_DELAY_SAMPLES / SOURCE_RATE : 0;

export class RequiemPlayer implements ChainOutput {
  private readonly chain: SongChain;
  private readonly gain: GainNode;
  private readonly buffers = new Map<number, AudioBuffer>();
  private readonly loading = new Set<number>();
  private readonly retryAt = new Map<number, number>();
  private stopped = false;
  private share = 1;

  constructor(private readonly ctx: AudioContext, bus: AudioNode, readonly mode: SongMode) {
    this.gain = ctx.createGain();
    this.gain.connect(bus);
    this.chain = new SongChain(this, REQUIEM_BLOCKS.map(b => b.seconds), mode);
  }

  get playing(): number | null { return this.chain.playing; }

  reach(checkpoint: number): void { this.chain.reach(checkpoint); }

  update(): void { if (!this.stopped) this.chain.update(); }

  level(value: number, seconds: number): void {
    if (value === this.share) return;
    this.share = value;
    const t = this.now(), g = this.gain.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(value, t + Math.max(0.02, seconds));
  }

  stop(seconds: number): void {
    if (this.stopped) return;
    this.stopped = true;
    this.chain.stop(seconds);
    this.buffers.clear();
  }

  now(): number { return this.ctx.currentTime; }

  ready(index: number): boolean {
    if (this.buffers.has(index)) return true;
    this.want(index);
    return false;
  }

  want(index: number): void {
    if (this.buffers.has(index) || this.loading.has(index) || this.now() < (this.retryAt.get(index) ?? 0)) return;
    this.loading.add(index);
    void fetch(`${import.meta.env?.BASE_URL ?? '/'}audio/requiem/${REQUIEM_BLOCKS[index].file}`)
      .then(r => { if (!r.ok) throw new Error(`${r.status}`); return r.arrayBuffer(); })
      .then(b => this.ctx.decodeAudioData(b))
      .then(buffer => {
        if (this.stopped) return;
        this.buffers.set(index, buffer);
        while (this.buffers.size > KEEP) this.buffers.delete(this.buffers.keys().next().value!);
      })
      .catch(() => { this.retryAt.set(index, this.now() + RETRY_S); })
      .finally(() => this.loading.delete(index));
  }

  start(index: number, at: number, fadeIn: number): ChainVoice {
    const buffer = this.buffers.get(index)!;
    const src = this.ctx.createBufferSource(), gain = this.ctx.createGain(), join = this.ctx.createGain();
    src.buffer = buffer;
    join.gain.setValueAtTime(0, at);
    join.gain.linearRampToValueAtTime(1, at + fadeIn);
    src.connect(gain).connect(join).connect(this.gain);
    src.onended = () => { src.disconnect(); gain.disconnect(); join.disconnect(); };
    src.start(at, requiemLead(buffer.duration, index));
    const ramp = (level: number, from: number, seconds: number) => {
      const g = gain.gain;
      g.cancelScheduledValues(from);
      g.setValueAtTime(g.value, from);
      g.linearRampToValueAtTime(level, from + seconds);
    };
    return {
      ramp: (level, seconds) => ramp(level, this.now(), seconds),
      release: (when, seconds) => {
        if (when < at) { src.stop(); return; }
        const t = Math.max(this.now(), when, at + fadeIn);
        join.gain.cancelScheduledValues(t);
        join.gain.setValueAtTime(1, t);
        join.gain.linearRampToValueAtTime(0, t + seconds);
        src.stop(t + seconds + 0.05);
      },
    };
  }
}

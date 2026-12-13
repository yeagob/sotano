import type { Polarity } from '../combat/polarity';
/** Preview only: preload after unlock; never fetch on firing, fall back to the original until ready. */
export class PreviewShots {
  private buffers: Partial<Record<Polarity, AudioBuffer>> = {};
  private loading = false;
  constructor(private positive: string, private negative: string) {}
  preload(ctx: AudioContext) {
    if (this.loading || (this.buffers.positive && this.buffers.negative)) return;
    this.loading = true;
    void Promise.all((['positive', 'negative'] as const).map(async p => {
      if (this.buffers[p]) return;
      try {
        const response = await fetch(p === 'positive' ? this.positive : this.negative);
        if (response.ok) this.buffers[p] = await ctx.decodeAudioData(await response.arrayBuffer());
      } catch { /* Retain original sound when unavailable. */ }
    })).finally(() => { this.loading = false; });
  }
  play(ctx: AudioContext, master: AudioNode, polarity: Polarity, pitch: number, level: number): boolean {
    const buffer = this.buffers[polarity];
    if (!buffer) return false;
    const source = ctx.createBufferSource(), gain = ctx.createGain();
    source.buffer = buffer; source.playbackRate.value = pitch;
    gain.gain.value = 0.8 * level;
    source.connect(gain).connect(master); source.start();
    return true;
  }
}

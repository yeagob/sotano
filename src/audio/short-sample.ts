export class ShortSample {
  private buffer: AudioBuffer | null = null;
  private loading = false;
  constructor(private readonly url: string, private readonly volume: number) {}

  preload(ctx: AudioContext): void {
    if (this.buffer || this.loading) return;
    this.loading = true;
    void fetch(this.url)
      .then(response => {
        if (!response.ok) throw new Error('Sound unavailable');
        return response.arrayBuffer();
      })
      .then(data => ctx.decodeAudioData(data))
      .then(buffer => { this.buffer = buffer; })
      .catch(() => {})
      .finally(() => { this.loading = false; });
  }

  play(ctx: AudioContext, master: AudioNode, speed: number, level: number): boolean {
    if (!this.buffer) return false;
    const source = ctx.createBufferSource(), gain = ctx.createGain();
    source.buffer = this.buffer;
    source.playbackRate.value = speed;
    gain.gain.value = this.volume * level;
    source.connect(gain).connect(master);
    source.start();
    return true;
  }
}

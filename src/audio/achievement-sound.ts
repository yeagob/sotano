import rewardUrl from './assets/achievement-luz.mp3?url';

/** An approved reward, decoded once after the user's audio-unlock gesture.
 * Playback remains synchronous. If decoding has not finished, the caller plays the original chime instead. */
export class AchievementSound {
  constructor(private readonly url = rewardUrl, private readonly volume = 0.25) {}
  private buffer: AudioBuffer | null = null;
  private loading = false;
  private playing: { source: AudioBufferSourceNode; gain: GainNode } | null = null;

  preload(ctx: AudioContext): void {
    if (this.buffer || this.loading) return;
    this.loading = true;
    void fetch(this.url)
      .then(response => {
        if (!response.ok) throw new Error('Achievement sound unavailable');
        return response.arrayBuffer();
      })
      .then(data => ctx.decodeAudioData(data))
      .then(buffer => { this.buffer = buffer; })
      .catch(() => { /* Keep the original synthetic chime as the offline/unsupported fallback. */ })
      .finally(() => { this.loading = false; });
  }

  /** Connect to the existing master, preserving its slow, silence, SFX and general-volume controls.
   * The cue-specific gain preserves its previous level after the 0.35 master. */
  play(ctx: AudioContext, master: AudioNode, speed: number, level = 1): boolean {
    if (!this.buffer) return false;
    // A replay replaces the previous reward instead of stacking several loud copies.
    this.stop(ctx, 0.012);
    const source = ctx.createBufferSource(), gain = ctx.createGain();
    this.playing = { source, gain };
    source.onended = () => { if (this.playing?.source === source) this.playing = null; };
    source.buffer = this.buffer;
    source.playbackRate.value = speed;
    gain.gain.value = this.volume * level;
    source.connect(gain).connect(master);
    source.start();
    return true;
  }

  stop(ctx: AudioContext, fade: number): void {
    if (!this.playing) return;
    this.playing.gain.gain.setTargetAtTime(0, ctx.currentTime, fade);
    this.playing.source.stop(ctx.currentTime + fade * 6);
    this.playing = null;
  }
}

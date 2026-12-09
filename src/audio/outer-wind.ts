// A quiet wind texture sent through the ordinary effects bus, distinct from music and game physics.
const shareOf = (v: number) => Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;

export class OuterWindVoice {
  private source: AudioBufferSourceNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private gain: GainNode | null = null;
  private lastAudible = 0;

  update(context: AudioContext, bus: AudioNode, whiteNoise: AudioBuffer, weight: number, phase: number) {
    if (context.state !== 'running') return;
    const t = context.currentTime, share = shareOf(weight);
    const audible = share > 0.015;
    if (audible) this.lastAudible = t;
    if (!this.source && audible) {
      this.source = context.createBufferSource();
      this.source.buffer = whiteNoise;
      this.source.loop = true;
      this.filter = context.createBiquadFilter();
      this.filter.type = 'bandpass';
      this.filter.Q.value = 0.63;
      this.gain = context.createGain();
      this.gain.gain.value = 0;
      this.source.connect(this.filter).connect(this.gain).connect(bus);
      this.source.start();
    }
    if (!this.source || !this.filter || !this.gain) return;
    if (!audible && t - this.lastAudible > 2.0) {
      this.dispose();
      return;
    }
    const swell = 0.68 + 0.32 * Math.sin(phase * 2.2);
    this.filter.frequency.setTargetAtTime(330 + 145 * swell, t, 0.26);
    this.gain.gain.setTargetAtTime(audible ? 0.095 * share * swell : 0, t, audible ? 0.25 : 0.40);
  }

  dispose() {
    this.source?.stop();
    this.source?.disconnect();
    this.filter?.disconnect();
    this.gain?.disconnect();
    this.source = null; this.filter = null; this.gain = null;
  }
}

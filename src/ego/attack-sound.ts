// The Ego's attack is a wordless, vowel-shaped pressure wave. It uses the game's
// existing effects bus; the text-only dialogue deliberately never calls it.
import { audioContext, effectsOut } from '../audio/sfx';

export type EgoAttackCue = 'voice' | 'windup' | 'charge' | 'impact' | 'brake';
type Tone = readonly [from: number, crest: number, end: number, gain: number, shape: OscillatorType];
type Formant = readonly [from: number, crest: number, end: number, q: number, gain: number];
type Gesture = {
  length: number;
  swell: number;
  body: readonly Tone[];
  throat?: readonly [Tone, readonly Formant[]];
};

const GESTURES: Record<EgoAttackCue, Gesture> = {
  voice: {
    length: .94, swell: .19,
    body: [[69, 83, 53, .10, 'triangle'], [138, 166, 106, .035, 'sine']],
    // Cross-fading /o/ and /a/ resonances give it a throat without making it speech.
    throat: [[69, 83, 53, .54, 'sawtooth'], [
      [408, 760, 370, 4.2, .62], [825, 1115, 720, 5.4, .46], [2230, 2490, 1800, 6, .18],
    ]],
  },
  windup: { length: .78, swell: .57, body: [[55, 94, 110, .085, 'triangle'], [166, 236, 274, .033, 'sine']] },
  charge: {
    length: .34, swell: .065, body: [[116, 88, 52, .083, 'triangle']],
    throat: [[101, 82, 45, .26, 'sawtooth'], [[650, 380, 172, 2.2, .52]]],
  },
  impact: { length: .42, swell: .025, body: [[107, 61, 34, .15, 'triangle'], [210, 132, 64, .04, 'sine']] },
  brake: { length: .56, swell: .085, body: [[79, 63, 48, .064, 'sine'], [138, 207, 207, .03, 'sine']] },
};

type Layer = { osc: OscillatorNode; nodes: AudioNode[] };
type CueGroup = { amp: GainNode; pan: StereoPannerNode; layers: Set<Layer> };
const MAX_GROUPS = 2;

function shape(param: AudioParam, a: number, b: number, c: number, at: number, peak: number, length: number) {
  param.setValueAtTime(a, at);
  param.exponentialRampToValueAtTime(b, at + peak);
  param.exponentialRampToValueAtTime(c, at + length);
}

export class EgoAttackSound {
  private readonly groups = new Map<EgoAttackCue, CueGroup>();

  play(cue: EgoAttackCue, stereo = 0): void {
    const ctx = audioContext(), bus = effectsOut();
    if (!ctx || ctx.state !== 'running' || !bus || this.groups.has(cue)) { return; }
    // A brake never plays through the remainder of an incoming charge or wind-up.
    if (cue === 'brake' || cue === 'impact' || cue === 'charge') {
      this.cancel('windup');
      this.cancel('charge');
    }
    while (this.groups.size >= MAX_GROUPS) {
      const oldest = this.groups.keys().next().value;
      if (!oldest) { break; }
      this.cancel(oldest);
    }

    const gesture = GESTURES[cue], now = ctx.currentTime;
    const amp = ctx.createGain(), pan = ctx.createStereoPanner();
    pan.pan.value = Number.isFinite(stereo) ? Math.min(1, Math.max(-1, stereo)) : 0;
    amp.gain.setValueAtTime(.0001, now);
    amp.gain.exponentialRampToValueAtTime(1, now + gesture.swell);
    amp.gain.exponentialRampToValueAtTime(.0001, now + gesture.length);
    amp.connect(pan).connect(bus);
    const group: CueGroup = { amp, pan, layers: new Set() };
    this.groups.set(cue, group);

    const add = (tone: Tone, formants?: readonly Formant[]) => {
      const [from, crest, end, weight, waveform] = tone;
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = waveform;
      gain.gain.value = weight;
      shape(osc.frequency, from, crest, end, now, gesture.swell, gesture.length);
      osc.connect(gain);
      const nodes: AudioNode[] = [osc, gain];
      if (!formants) { gain.connect(amp); }
      for (const [low, vowel, dark, q, weight] of formants ?? []) {
        const filter = ctx.createBiquadFilter(), output = ctx.createGain();
        filter.type = 'bandpass';
        filter.Q.value = q;
        output.gain.value = weight;
        shape(filter.frequency, low, vowel, dark, now, gesture.swell, gesture.length);
        gain.connect(filter).connect(output).connect(amp);
        nodes.push(filter, output);
      }
      const layer = { osc, nodes };
      group.layers.add(layer);
      osc.onended = () => {
        for (const node of layer.nodes) { node.disconnect(); }
        group.layers.delete(layer);
        if (!group.layers.size) {
          if (this.groups.get(cue) === group) { this.groups.delete(cue); }
          amp.disconnect();
          pan.disconnect();
        }
      };
      osc.start(now);
      osc.stop(now + gesture.length + .015);
    };

    for (const tone of gesture.body) { add(tone); }
    if (gesture.throat) { add(...gesture.throat); }
  }

  private cancel(cue: EgoAttackCue): void {
    const group = this.groups.get(cue);
    if (!group) { return; }
    this.groups.delete(cue);
    const now = group.amp.context.currentTime;
    const stop = now + .025;
    const envelope = group.amp.gain;
    if (typeof envelope.cancelAndHoldAtTime === 'function') {
      envelope.cancelAndHoldAtTime(now);
    } else {
      const level = envelope.value;
      envelope.cancelScheduledValues(now);
      envelope.setValueAtTime(level, now);
    }
    envelope.linearRampToValueAtTime(0, stop);
    for (const { osc } of group.layers) { osc.stop(stop + .005); }
  }

  dispose(): void {
    for (const cue of this.groups.keys()) { this.cancel(cue); }
  }
}

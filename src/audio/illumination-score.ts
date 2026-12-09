// An original score for Unity: one small bell motif rises with the platform, changes colour under the words
// and comes home on D(add9). This music goes to the ordinary music bus, never directly to the speakers.
import { FINALE_HANDOFF, FINALE_LINES, FINALE_MAX_FRAME_S, FINALE_READY } from '../sky/totality/finale-timing';

interface Note { at: number; midi: number; length: number; gain: number; pan: number; kind: 'bell' | 'air' }
const bell = (at: number, midi: number, length: number, gain: number, pan = 0): Note => ({ at, midi, length, gain, pan, kind: 'bell' });
const air = (at: number, midi: number, length: number, gain: number, pan = 0): Note => ({ at, midi, length, gain, pan, kind: 'air' });
const [join, thank, carry, share] = FINALE_LINES.map(b => b.at);

export const ILLUMINATION_SCORE: readonly Note[] = [
  // The climb: a single rising motif over the faint resonance of D and A.
  air(FINALE_HANDOFF.FIRST_NOTE, 38, 4.4, 0.036), bell(2.62, 62, 3.5, 0.10, -0.22),
  bell(3.35, 69, 3.6, 0.12, 0.18), bell(4.09, 74, 3.6, 0.125, -0.10),
  air(4.12, 45, 6.5, 0.052, -0.30), bell(4.72, 78, 4.1, 0.145, 0.28),
  bell(5.43, 76, 3.4, 0.10, -0.23), bell(6.23, 81, 3.65, 0.16, 0.26),
  air(6.8, 54, 6.7, 0.044, 0.28), bell(7.23, 83, 4.5, 0.14, 0.08),
  bell(8.12, 86, 4.5, 0.17, -0.18),
  // Each melodic change coincides with a phrase, and leaves room around it.
  air(join, 43, 5.2, 0.052), bell(join, 67, 3.2, 0.16, -0.28),
  bell(join + 0.19, 74, 3.8, 0.12, 0.24), bell(join + 1.27, 83, 4.0, 0.12),
  air(thank, 47, 5.8, 0.056, -0.24), bell(thank, 71, 3.55, 0.15, 0.17),
  bell(thank + 0.44, 78, 3.8, 0.155, -0.21), bell(thank + 1.51, 81, 3.0, 0.12, 0.28),
  air(carry, 45, 4.9, 0.066, 0.26), bell(carry, 69, 3.6, 0.17, -0.23),
  bell(carry + 0.24, 76, 3.6, 0.17, 0.25), bell(carry + 1.24, 83, 3.8, 0.165),
  bell(carry + 2.00, 88, 3.7, 0.14, 0.28),
  // Widest chord at the invitation to share. Nothing pulses under the final held line.
  air(share - 0.17, 38, 5.7, 0.09), air(share - 0.11, 57, 5.6, 0.062, 0.28),
  bell(share, 62, 5.2, 0.21, -0.29), bell(share + 0.14, 69, 5.1, 0.17, 0.23),
  bell(share + 0.24, 76, 5.0, 0.18, -0.13), bell(share + 0.4, 78, 5.0, 0.19, 0.21),
  bell(share + 0.57, 86, 5.1, 0.20, -0.07), bell(share + 1.25, 88, 4.2, 0.10, 0.29),
  bell(FINALE_READY - 1.8, 74, 3.0, 0.055, -0.08),
];

export function midiHz(note: number): number { return 440 * 2 ** ((note - 69) / 12); }

/** Observe the game clock, not the audio clock: do not schedule future beats that can outrun a slow physical ascent. */
export class ScoreCursor {
  private next = 0;
  private last = -Infinity;
  constructor(private readonly notes = [...ILLUMINATION_SCORE].sort((a, b) => a.at - b.at), private readonly late = FINALE_MAX_FRAME_S) {}
  advance(elapsed: number, play: (note: Note) => void) {
    if (!Number.isFinite(elapsed) || elapsed < this.last) return;
    this.last = elapsed;
    while (this.next < this.notes.length && this.notes[this.next].at <= elapsed + 1e-8) {
      const n = this.notes[this.next++];
      if (elapsed - n.at <= this.late + 1e-8) play(n);
    }
  }
}

class BellOutput {
  private readonly sum: GainNode;
  private readonly echo: DelayNode;
  private readonly tail: GainNode;
  private readonly voices = new Set<OscillatorNode>();
  private disposed = false;

  constructor(private readonly ctx: BaseAudioContext, target: AudioNode) {
    const sum = this.sum = ctx.createGain(), echo = this.echo = ctx.createDelay(0.62), tail = this.tail = ctx.createGain();
    sum.gain.value = 0.72;
    echo.delayTime.value = 0.29;
    tail.gain.value = 0.17;
    sum.connect(target);
    sum.connect(echo).connect(tail).connect(target);
  }

  note(note: Note, at: number) {
    if (this.disposed) return;
    const c = this.ctx, group = c.createGain(), pan = c.createStereoPanner();
    pan.pan.value = note.pan;
    group.connect(pan).connect(this.sum);
    const partials = note.kind === 'bell' ? [[1, 0.82, 1], [2.01, 0.23, 0.54], [3.73, 0.11, 0.36]]
      : [[1, 0.71, 1], [1.50, 0.24, 0.83]];
    let count = partials.length;
    for (const [ratio, weight, length] of partials) {
      const finish = at + note.length * length;
      const attack = Math.min((finish - at) * 0.18, note.kind === 'bell' ? 0.021 : 0.64);
      const volume = note.gain * weight;
      const o = c.createOscillator(), envelope = c.createGain();
      o.type = 'sine';
      o.frequency.value = midiHz(note.midi) * ratio;
      envelope.gain.setValueAtTime(0.0001, at);
      envelope.gain.exponentialRampToValueAtTime(Math.max(0.00011, volume), at + attack);
      envelope.gain.exponentialRampToValueAtTime(0.0001, finish);
      o.connect(envelope).connect(group);
      this.voices.add(o);
      o.start(at);
      o.stop(finish + 0.015);
      o.onended = () => {
        this.voices.delete(o);
        o.disconnect(); envelope.disconnect();
        if (--count === 0) { group.disconnect(); pan.disconnect(); }
        if (!this.voices.size && this.disposed) this.disconnect();
      };
    }
  }

  private disconnect() { this.sum.disconnect(); this.echo.disconnect(); this.tail.disconnect(); }

  stop() {
    if (this.disposed) return;
    this.disposed = true;
    const t = this.ctx.currentTime;
    this.sum.gain.cancelScheduledValues(t);
    this.sum.gain.setTargetAtTime(0.0001, t, 0.075);
    this.tail.gain.cancelScheduledValues(t);
    this.tail.gain.setTargetAtTime(0.0001, t, 0.075);
    for (const o of this.voices) { try { o.stop(t + 0.3); } catch { /* completed */ } }
    if (!this.voices.size) this.disconnect();
  }
}

export class IlluminationPlayer {
  private readonly output: BellOutput;
  private readonly cursor = new ScoreCursor();
  constructor(private readonly context: AudioContext, target: AudioNode) { this.output = new BellOutput(context, target); }
  advance(elapsed: number) {
    if (this.context.state !== 'running') return;
    this.cursor.advance(elapsed, n => this.output.note(n, this.context.currentTime + 0.012));
  }
  stop() { this.output.stop(); }
}

/** An offline audit of this exact score and synthesis, not the frame-driven playback used in the game. */
export function auditionIlluminationScore(context: BaseAudioContext, target: AudioNode) {
  const b = new BellOutput(context, target);
  for (const note of ILLUMINATION_SCORE) b.note(note, 0.025 + note.at);
  return b;
}
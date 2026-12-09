// An original score for Unity: one small bell motif rises with the platform, changes colour under the words
// and comes home on D(add9). This music goes to the ordinary music bus, never directly to the speakers.
import { FINALE_LINES, FINALE_READY } from '../sky/totality/finale-timing';

interface Note { at: number; midi: number; length: number; gain: number; pan: number; kind: 'bell' | 'air' }
const bell = (at: number, midi: number, length: number, gain: number, pan = 0): Note => ({ at, midi, length, gain, pan, kind: 'bell' });
const air = (at: number, midi: number, length: number, gain: number, pan = 0): Note => ({ at, midi, length, gain, pan, kind: 'air' });
const [join, thank, carry, share] = FINALE_LINES.map(b => b.at);

export const ILLUMINATION_SCORE: readonly Note[] = [
  // The climb: a single rising motif over the faint resonance of D and A.
  air(0.35, 38, 6.1, 0.036), bell(0.72, 62, 3.8, 0.10, -0.22),
  bell(1.82, 69, 3.6, 0.12, 0.18), bell(3.12, 74, 3.6, 0.125, -0.10),
  air(3.7, 45, 6.5, 0.052, -0.30), bell(4.55, 78, 4.1, 0.145, 0.28),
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

export function playIlluminationScore(ctx: BaseAudioContext, target: AudioNode, elapsed: number, section: 'rise' | 'words') {
  const origin = ctx.currentTime + 0.025;
  const sum = ctx.createGain(), echo = ctx.createDelay(0.62), tail = ctx.createGain();
  sum.gain.value = 0.72;
  echo.delayTime.value = 0.29;
  tail.gain.value = 0.17;
  sum.connect(target);
  sum.connect(echo).connect(tail).connect(target);
  let live = 0, disposed = false;
  const stop = () => {
    if (disposed) return;
    disposed = true;
    const t = ctx.currentTime;
    sum.gain.cancelScheduledValues(t);
    sum.gain.setTargetAtTime(0.0001, t, 0.075);
    tail.gain.cancelScheduledValues(t);
    tail.gain.setTargetAtTime(0.0001, t, 0.075);
    for (const o of voices) { try { o.stop(t + 0.3); } catch { /* completed */ } }
  };
  const disconnect = () => { sum.disconnect(); echo.disconnect(); tail.disconnect(); };
  const voices: OscillatorNode[] = [];
  for (const note of ILLUMINATION_SCORE) {
    if ((note.at < join) !== (section === 'rise')) continue;
    const group = ctx.createGain(), pan = ctx.createStereoPanner();
    pan.pan.value = note.pan;
    group.connect(pan).connect(sum);
    let voiceCount = 0;
    const partials = note.kind === 'bell' ? [[1, 0.82, 1], [2.01, 0.23, 0.54], [3.73, 0.11, 0.36]]
      : [[1, 0.71, 1], [1.50, 0.24, 0.83]];
    for (const [ratio, weight, length] of partials) {
      const remaining = note.at + note.length * length - elapsed;
      if (remaining <= 0.04) continue;
      const at = origin + Math.max(0, note.at - elapsed), finish = origin + remaining;
      const duration = finish - at;
      const attack = Math.min(duration * 0.18, note.kind === 'bell' ? 0.021 : 0.64);
      const volume = note.gain * weight * Math.exp(-2.2 * Math.max(0, elapsed - note.at) / note.length);
      const o = ctx.createOscillator(), envelope = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = midiHz(note.midi) * ratio;
      envelope.gain.setValueAtTime(0.0001, at);
      envelope.gain.exponentialRampToValueAtTime(Math.max(0.00011, volume), at + attack);
      envelope.gain.exponentialRampToValueAtTime(0.0001, finish);
      o.connect(envelope).connect(group);
      o.start(at);
      o.stop(finish + 0.015);
      live++; voiceCount++; voices.push(o);
      o.onended = () => {
        o.disconnect(); envelope.disconnect();
        if (--voiceCount === 0) { group.disconnect(); pan.disconnect(); }
        if (--live === 0) disconnect();
      };
    }
    if (!voiceCount) { group.disconnect(); pan.disconnect(); }
  }
  if (!live) disconnect();
  return { stop };
}

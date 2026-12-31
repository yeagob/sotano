import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { HEART_NOTES } from '../src/audio/cues';
import { HEART_KINDS } from '../src/content/heart-art';

const { plays, ready } = vi.hoisted(() => ({ plays: [] as string[], ready: { value: true } }));
vi.mock('../src/audio/achievement-sound', () => ({
  AchievementSound: class {
    private readonly name: string;
    constructor(url: string) { this.name = /([a-z-]+)\.mp3/.exec(url)?.[1] ?? url; }
    preload() {}
    stop() {}
    play() { if (ready.value) plays.push(this.name); return ready.value; }
  },
}));

let audio: typeof import('../src/audio/sfx');
const heard = (play: () => void) => { plays.length = 0; play(); return [...plays]; };

beforeAll(async () => {
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
  const node = (): unknown => new Proxy({}, { get: (_, key) => key === 'connect' ? (to: unknown) => to : typeof key === 'string' && /^(gain|frequency|Q|playbackRate|detune|pan|threshold|knee|ratio|attack|release)$/.test(key) ? param() : () => {}, set: () => true });
  class FakeContext {
    currentTime = 0;
    sampleRate = 48000;
    state = 'running';
    destination = node();
    createBuffer(_: number, length: number) { return { getChannelData: () => new Float32Array(length) }; }
  }
  for (const make of ['Gain', 'Oscillator', 'BufferSource', 'BiquadFilter', 'Delay', 'DynamicsCompressor', 'StereoPanner', 'Convolver', 'WaveShaper'])
    (FakeContext.prototype as unknown as Record<string, () => unknown>)[`create${make}`] = node;
  vi.stubGlobal('window', { AudioContext: FakeContext });
  vi.stubGlobal('AudioContext', FakeContext);
  audio = await import('../src/audio/sfx');
  audio.unlockAudio();
});
beforeEach(() => { ready.value = true; });

describe('the sounds the owner chose (#1290)', () => {
  it.each([[0, 'practice-brote'], [1, 'practice-brote'], [2, 'practice-aliento'], [3, 'practice-semilla']] as const)('a practice of quality %i plays %s', (quality, name) => {
    expect(heard(() => audio.sfx2.item(quality))).toEqual([name]);
  });

  it('a Tier 4 practice plays the bowl together with nebulosa', () => {
    expect(heard(() => audio.sfx2.rareItem())).toEqual(['practice-cuenco', 'practice-nebulosa']);
  });

  it('an achievement sounds like the place where it was earned', () => {
    expect(heard(() => audio.sfx3.achievement('surface'))).toEqual(['achievement-amanecer']);
    expect(heard(() => audio.sfx3.achievement('roots'))).toEqual(['achievement-raices']);
  });

  it('an object plays the wood, and still sounds while the recording loads', () => {
    expect(heard(() => audio.sfx.pickup())).toEqual(['pickup-madera']);
    ready.value = false;
    expect(() => audio.sfx.pickup()).not.toThrow();
  });
});

describe('every heart has its own note (#1258)', () => {
  it('no two hearts share a first note or an answer, and every answer rises', () => {
    const notes = HEART_KINDS.map(kind => HEART_NOTES[kind]);
    expect(new Set(notes.map(([first]) => first)).size).toBe(HEART_KINDS.length);
    expect(new Set(notes.map(([, answer]) => answer)).size).toBe(HEART_KINDS.length);
    for (const [first, answer] of notes) expect(answer).toBeGreaterThan(first);
  });

  it('no heart shares the bomb pickup\'s two notes', () => {
    for (const kind of HEART_KINDS) expect(HEART_NOTES[kind], kind).not.toEqual([523, 784]);
  });

  it('the red heart keeps the approved notes', () => {
    expect(HEART_NOTES.red).toEqual([659, 1046.5]);
  });
});

import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { FakeBuffer, FakeContext } from './helpers/offline-audio';

interface Entry { id: string; file: string; duration: number }

it('sounds without a dip for as long as the worm is on the surface, then fades once', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const manifest = JSON.parse(readFileSync('public/audio/music/manifest.json', 'utf8')) as { segments: Entry[] };
  let ctx!: FakeContext;
  const started: string[] = [];
  const names = new WeakMap<object, string>();
  const sizes = new Map(manifest.segments.map((s, i) => [i + 1, s]));
  class Ctx extends FakeContext {
    constructor() { super(); ctx = this; }
    decodeAudioData(bytes: ArrayBuffer) {
      const s = sizes.get(bytes.byteLength)!, buffer = new FakeBuffer(1, Math.round(s.duration * 8000), 8000);
      names.set(buffer, s.id);
      return Promise.resolve(buffer);
    }
  }
  vi.stubGlobal('AudioContext', Ctx);
  vi.stubGlobal('fetch', async (url: string) => {
    await new Promise(resolve => setTimeout(resolve, 1200));
    const i = manifest.segments.findIndex(s => url.endsWith('/' + s.file));
    return { ok: true, json: async () => manifest, arrayBuffer: async () => new ArrayBuffer(i + 1) };
  });
  const { unlockAudio } = await import('../src/audio/sfx');
  const { music } = await import('../src/audio/music');
  unlockAudio();
  type Voice = { t0: number; t1: number; offset: number; buffer: FakeBuffer & { duration: number }; outs: { gain: { at(t: number): number } }[] };
  const voices = () => ctx.nodes.filter(n => 'buffer' in n && (n as unknown as Voice).t0 < Infinity) as unknown as Voice[];
  const level = () => {
    const t = ctx.currentTime;
    return Math.sqrt(voices().reduce((sum, v) => {
      const sounding = t >= v.t0 && t < Math.min(v.t1, v.t0 + v.buffer.duration - v.offset);
      return sum + (sounding ? v.outs[0].gain.at(t) ** 2 : 0);
    }, 0));
  };
  const advance = async (seconds: number, sample?: () => void) => {
    for (let i = 0; i < Math.round(seconds / .05); i++) {
      ctx.currentTime += .05;
      await vi.advanceTimersByTimeAsync(50);
      sample?.();
    }
  };
  try {
    music.runStart();
    music.outerEpic(true);
    await advance(5);
    let quietest = Infinity;
    await advance(240, () => { music.outerEpic(true); quietest = Math.min(quietest, level()); });
    for (const v of voices()) started.push(names.get(v.buffer)!);
    expect(quietest).toBeGreaterThan(.9);
    expect(started.length).toBeGreaterThan(8);
    expect(new Set(started)).toEqual(new Set(['weight-of-silence-02', 'weight-of-silence-03', 'weight-of-silence-04', 'weight-of-silence-05']));
    for (let i = 1; i < started.length; i++) expect(Number(started[i].slice(-2))).toBe((Number(started[i - 1].slice(-2)) - 2 + 1) % 4 + 2);
    const count = voices().length;
    music.outerEpic(false);
    await advance(.3);
    expect(level()).toBeGreaterThan(.95);
    await advance(.9);
    expect(level()).toBeGreaterThan(.1);
    await advance(1.2);
    expect(level()).toBe(0);
    expect(voices()).toHaveLength(count);
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

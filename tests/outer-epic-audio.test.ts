import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { FakeBuffer, FakeContext } from './helpers/offline-audio';

it('plays only the existing boss track, without retriggering or bypassing the music bus', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const manifest = JSON.parse(readFileSync('public/audio/music/manifest.json', 'utf8'));
  const bossFiles = new Set<string>(manifest.segments.filter((s: {track: string}) => s.track === 'weight-of-silence').map((s: {file: string}) => s.file));
  const requests: string[] = [];
  let ctx!: FakeContext;
  class Ctx extends FakeContext {
    constructor() { super(); ctx = this; }
    decodeAudioData() { return Promise.resolve(new FakeBuffer(1, 30 * 48000, 48000)); }
  }
  vi.stubGlobal('AudioContext', Ctx);
  vi.stubGlobal('fetch', async (url: string) => {
    requests.push(url);
    return { ok: true, json: async () => manifest, arrayBuffer: async () => new ArrayBuffer(8) };
  });
  const { unlockAudio } = await import('../src/audio/sfx');
  const { MUSIC_LEVEL, music } = await import('../src/audio/music');
  const { setMuted, setVolume } = await import('../src/audio/mix');
  unlockAudio();
  const prior = ctx.nodes.length;
  const advance = async (ms: number) => {
    for (let t = 0; t < ms; t += 50) {
      ctx.currentTime += .05;
      await vi.advanceTimersByTimeAsync(50);
    }
  };
  const bossRequests = () => requests.filter(u => [...bossFiles].some(f => u.endsWith('/' + f)));
  const voices = () => ctx.nodes.filter(n => 'buffer' in n && (n as unknown as { t0: number }).t0 < Infinity);
  try {
    music.runStart();
    music.outerEpic(true);
    await advance(750);
    expect(bossRequests()).toHaveLength(1);
    expect(voices()).toHaveLength(1);
    const outputs = ctx.nodes.slice(prior).filter(n => n.outs.includes(ctx.destination));
    expect(outputs).toHaveLength(1);
    const gain = outputs[0] as unknown as { gain: { at(t: number): number } };
    expect(gain.gain.at(ctx.currentTime)).toBeCloseTo(MUSIC_LEVEL);
    for (let i = 0; i < 10; i++) music.outerEpic(true);
    music.fightEnd(); // unrelated fight end doesn't stop or restart a claimed outer cue
    setVolume('music', 50);
    await advance(250);
    expect(gain.gain.at(ctx.currentTime)).toBeCloseTo(MUSIC_LEVEL / 2);
    setMuted('music', true);
    await advance(1300);
    expect(gain.gain.at(ctx.currentTime)).toBe(0);
    setMuted('music', false);
    await advance(1300);
    expect(gain.gain.at(ctx.currentTime)).toBeCloseTo(MUSIC_LEVEL / 2);
    expect(bossRequests()).toHaveLength(1);
    expect(voices()).toHaveLength(1);
    const first = voices()[0] as unknown as { t1: number };
    music.outerEpic(false);
    await advance(1750);
    expect(first.t1).toBeLessThan(ctx.currentTime);
    expect(bossRequests()).toHaveLength(1);
  } finally {
    setMuted('music', false);
    setVolume('music', 100);
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

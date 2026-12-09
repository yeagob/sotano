import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { FakeBuffer, FakeContext } from './helpers/offline-audio';

it.each([
  ['retains the live dungeon boss before a later outdoor claim', false],
  ['hands the cue to the outdoor fight when the queued dungeon boss ends', true],
])('%s while the manifest is unresolved', async (_title, dungeonEndsWhilePending) => {
  vi.resetModules();
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const manifest = JSON.parse(readFileSync('public/audio/music/manifest.json', 'utf8'));
  let supplyManifest!: (m: typeof manifest) => void;
  const waiting = new Promise<typeof manifest>(resolve => { supplyManifest = resolve; });
  let ctx!: FakeContext;
  class Ctx extends FakeContext {
    constructor() { super(); ctx = this; }
    decodeAudioData() { return Promise.resolve(new FakeBuffer(1, 30 * 48000, 48000)); }
  }
  vi.stubGlobal('AudioContext', Ctx);
  vi.stubGlobal('fetch', async (url: string) => ({
    ok: true, json: () => waiting, arrayBuffer: async () => new ArrayBuffer(url.includes('weight-of-silence') ? 8 : 16),
  }));
  const { unlockAudio } = await import('../src/audio/sfx');
  const { music } = await import('../src/audio/music');
  unlockAudio();
  const advance = async (ms: number) => {
    for (let t = 0; t < ms; t += 50) {
      ctx.currentTime += .05;
      await vi.advanceTimersByTimeAsync(50);
    }
  };
  const voices = () => ctx.nodes.filter(n => 'buffer' in n && (n as unknown as { t0: number }).t0 < Infinity);
  try {
    music.runStart();
    music.boss();
    music.outerEpic(true);
    await advance(200);
    expect(voices()).toHaveLength(0);
    if (dungeonEndsWhilePending) music.fightEnd('boss');
    supplyManifest(manifest);
    await advance(700);
    expect(voices()).toHaveLength(1);
    const dungeonVoice = voices()[0] as unknown as { t1: number };
    const naturalStop = dungeonVoice.t1;
    music.outerEpic(false);
    await advance(2250);
    if (dungeonEndsWhilePending) {
      // The surviving outside request owns this voice, so resurfacing/leaving fades it.
      expect(dungeonVoice.t1).toBeLessThan(naturalStop);
    } else {
      expect(dungeonVoice.t1).toBe(naturalStop);
      music.fightEnd('boss');
      await advance(1650);
    }
    expect(dungeonVoice.t1).toBeLessThan(ctx.currentTime);
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

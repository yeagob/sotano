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
    const naturalFirstStop = first.t1;
    music.outerEpic(false);
    await advance(150);
    music.outerEpic(true);
    await advance(550); // reacquiring during the release hold keeps the exact same source
    expect(first.t1).toBe(naturalFirstStop);
    expect(voices()).toHaveLength(1);

    music.outerEpic(false);
    await advance(550); // reacquiring after the fade began must not start a second boss source yet
    expect(first.t1).toBeLessThan(naturalFirstStop);
    const fadingUntil = first.t1;
    music.outerEpic(true);
    await advance(600);
    expect(ctx.currentTime).toBeLessThan(fadingUntil);
    expect(voices()).toHaveLength(1);
    await advance(1200);
    expect(voices()).toHaveLength(2);
    const reacquired = voices()[1] as unknown as { t0: number; t1: number };
    expect(reacquired.t0).toBeGreaterThanOrEqual(fadingUntil);
    music.outerEpic(false);
    await advance(2250);
    expect(reacquired.t1).toBeLessThan(ctx.currentTime);
    const beforeSanctuaryRequests = bossRequests().length;

    // Sanctuary pauses the game. Even if a cue is requested, then cleared, while it owns audio,
    // the old request must not play underneath the meditation or on return.
    music.meditationOpen();
    const beforeSanctuary = voices().length;
    music.outerEpic(true);
    await advance(2000);
    expect(voices()).toHaveLength(beforeSanctuary);
    music.outerEpic(false);
    music.meditationClose();
    await advance(1000);
    expect(bossRequests()).toHaveLength(beforeSanctuaryRequests);

    // An actual dungeon boss can claim the shared loop without a duplicate or a premature fade.
    music.outerEpic(true);
    await advance(750);
    const claimed = voices().at(-1) as unknown as { t1: number };
    const naturalStop = claimed.t1;
    const beforeClaim = voices().length;
    music.boss();
    music.fightEnd(); // clearing an unrelated challenge while both signals exist cannot steal the boss
    music.outerEpic(false);
    await advance(1000);
    expect(voices()).toHaveLength(beforeClaim);
    expect(claimed.t1).toBe(naturalStop);
    music.fightEnd('boss');
    await advance(1700);
    expect(claimed.t1).toBeLessThan(ctx.currentTime);

    // The existing cinematic starts its own score; later outer requests cannot add a boss voice.
    music.illumination(0);
    const beforeFinale = voices().length;
    music.outerEpic(true);
    await advance(2000);
    expect(voices()).toHaveLength(beforeFinale);
    music.outerEpic(false);
    music.endIllumination();

    for (const owner of ['outer', 'dungeon'] as const) {
      music.runStart();
      if (owner === 'outer') music.outerEpic(true);
      else music.boss();
      await advance(900);
      const outgoing = voices().at(-1) as unknown as { t0: number; t1: number };
      const count = voices().length;
      expect(outgoing.t0).toBeGreaterThan(ctx.currentTime - .9);
      music.meditationOpen();
      const scheduledStop = outgoing.t1;
      music.meditationClose();
      await advance(850);
      expect(ctx.currentTime).toBeLessThan(scheduledStop);
      expect(voices()).toHaveLength(count);
      await advance(1000);
      expect(voices()).toHaveLength(count + 1);
      const resumed = voices().at(-1) as unknown as { t0: number };
      expect(resumed.t0).toBeGreaterThanOrEqual(scheduledStop);
      if (owner === 'outer') music.outerEpic(false, true);
      else music.fightEnd('boss');
      await advance(2250);
    }
  } finally {
    setMuted('music', false);
    setVolume('music', 100);
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

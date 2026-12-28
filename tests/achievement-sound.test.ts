import { afterEach, describe, expect, it, vi } from 'vitest';
import { AchievementSound } from '../src/audio/achievement-sound';

const flush = () => new Promise(resolve => setTimeout(resolve, 0));
function setup() {
  const sources: { buffer: unknown; playbackRate: { value: number }; connect: ReturnType<typeof vi.fn>; start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn>; onended?: () => void }[] = [];
  const gain = { gain: { value: 0, setTargetAtTime: vi.fn() }, connect: vi.fn() };
  const ctx = {
    decodeAudioData: vi.fn(async () => ({ duration: 3.08 })),
    createBufferSource: () => { const s = { buffer: null, playbackRate: { value: 1 }, connect: vi.fn(() => gain), start: vi.fn(), stop: vi.fn(), onended: undefined }; sources.push(s); return s; },
    createGain: () => gain,
  } as unknown as AudioContext;
  return { ctx, sources, gain };
}

afterEach(() => vi.unstubAllGlobals());

describe('approved achievement sound', () => {
  it('immediately falls back during loading, then plays at the shared master and world speed', async () => {
    const { ctx, sources, gain } = setup();
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(16) })));
    const sound = new AchievementSound('reward.mp3', 0.25);
    sound.preload(ctx);
    const master = {} as AudioNode;
    expect(sound.play(ctx, master, 1)).toBe(false); // caller sounds the original, never a delayed or silent event
    await flush();
    expect(sound.play(ctx, master, 0.5)).toBe(true);
    expect(sources[0].start).toHaveBeenCalledOnce();
    expect(sources[0].playbackRate.value).toBe(0.5);
    expect(gain.gain.value).toBe(0.25);
    expect(gain.connect).toHaveBeenCalledWith(master);
    expect(sound.play(ctx, master, 1)).toBe(true);
    expect(sources[0].stop).toHaveBeenCalledOnce(); // no pile-up on repeated notices
    expect(sources[1].start).toHaveBeenCalledOnce();
  });

  it('falls back safely when the file is absent and can retry on another unlock', async () => {
    const { ctx } = setup();
    const fetcher = vi.fn(async () => ({ ok: false }));
    vi.stubGlobal('fetch', fetcher);
    const sound = new AchievementSound('reward.mp3', 0.25);
    sound.preload(ctx);
    await flush();
    expect(sound.play(ctx, {} as AudioNode, 1)).toBe(false);
    sound.preload(ctx);
    await flush();
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
});

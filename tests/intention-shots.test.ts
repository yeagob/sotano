import { afterEach, describe, expect, it, vi } from 'vitest';
import { IntentionShots } from '../src/audio/intention-shots';
const flush = () => new Promise(resolve => setTimeout(resolve, 0));
function setup() {
  const sources: { buffer: unknown; playbackRate: { value: number }; connect: ReturnType<typeof vi.fn>; start: ReturnType<typeof vi.fn> }[] = [];
  const gain = { gain: { value: 0 }, connect: vi.fn() };
  const ctx = { decodeAudioData: vi.fn(async (data: ArrayBuffer) => ({ data })), createBufferSource: () => { const s = { buffer: null, playbackRate: { value: 1 }, connect: vi.fn(() => gain), start: vi.fn() }; sources.push(s); return s; }, createGain: () => gain } as unknown as AudioContext;
  return { ctx, sources, gain };
}
afterEach(() => vi.unstubAllGlobals());
describe('intention shots', () => {
  it('preloads each polarity once, falls back before ready, and plays through the master at world pitch and voice level', async () => {
    const { ctx, sources, gain } = setup(); const fetcher = vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(16) })); vi.stubGlobal('fetch', fetcher);
    const sound = new IntentionShots('positive', 'negative'); const master = {} as AudioNode;
    sound.preload(ctx); sound.preload(ctx);
    expect(sound.play(ctx, master, 'positive', 1, 1)).toBe(false); await flush();
    expect(fetcher.mock.calls.length).toBe(2); expect(sound.play(ctx, master, 'positive', 0.5, 0.75)).toBe(true);
    expect(sound.play(ctx, master, 'negative', 1, 1)).toBe(true); expect(sources).toHaveLength(2);
    expect(sources[0].playbackRate.value).toBe(0.5); expect(sources[0].start).toHaveBeenCalledOnce(); expect(gain.connect).toHaveBeenCalledWith(master);
    expect(fetcher.mock.calls.length).toBe(2);
  });
  it('falls back independently on failed audio and retries on a later unlock', async () => {
    const { ctx } = setup(); const fetcher = vi.fn(async () => ({ ok: false })); vi.stubGlobal('fetch', fetcher);
    const sound = new IntentionShots('positive', 'negative'); sound.preload(ctx); await flush();
    expect(sound.play(ctx, {} as AudioNode, 'negative', 1, 1)).toBe(false); sound.preload(ctx); await flush(); expect(fetcher).toHaveBeenCalledTimes(4);
  });
});

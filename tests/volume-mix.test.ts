// The volume levels of the player's mixer (issue #618): general, music and effects, each 0 to 100 in steps of 10, kept
// per browser beside the mute switches (src/audio/mix.ts, docs/design/built/feel/music/RULES.md, the Sound page).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Mix = typeof import('../src/audio/mix');

/** A `localStorage` stand-in that keeps its values in a map, so a fresh module reads what the last one wrote. */
function store(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => (map.has(k) ? map.get(k)! : null),
    setItem: (k: string, v: string) => { map.set(k, String(v)); },
  });
  return map;
}

/** The mixer as a new page loads it: a fresh module that reads the stored levels once. */
async function load(): Promise<Mix> {
  vi.resetModules();
  return import('../src/audio/mix');
}

beforeEach(() => { vi.resetModules(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('volume levels (issue #618)', () => {
  it('starts every level at 100 with no store', async () => {
    vi.stubGlobal('localStorage', undefined);
    const mix = await load();
    expect(mix.volumeOf('general')).toBe(100);
    expect(mix.volumeOf('music')).toBe(100);
    expect(mix.volumeOf('sfx')).toBe(100);
    expect(mix.volumeShare('music')).toBe(1);
  });

  it('cleans a level to a multiple of 10 within 0 to 100', async () => {
    const mix = await load();
    expect(mix.cleanVolume(47)).toBe(50);
    expect(mix.cleanVolume('33')).toBe(30);
    expect(mix.cleanVolume(-20)).toBe(0);
    expect(mix.cleanVolume(250)).toBe(100);
    expect(mix.cleanVolume(NaN)).toBe(100);
    expect(mix.cleanVolume('loud')).toBe(100);
    expect(mix.cleanVolume(undefined)).toBe(100);
  });

  it('sets a level, returns the cleaned value and tells listeners only on a real change', async () => {
    const mix = await load();
    const seen: number[] = [];
    const stop = mix.onMixChange(() => seen.push(mix.volumeOf('music')));
    expect(mix.setVolume('music', 100)).toBe(100);
    expect(seen).toEqual([]);
    expect(mix.setVolume('music', 42)).toBe(40);
    expect(mix.volumeOf('music')).toBe(40);
    expect(mix.volumeShare('music')).toBe(0.4);
    expect(seen).toEqual([40]);
    stop();
    mix.setVolume('music', 0);
    expect(seen).toEqual([40]);
  });

  it('keeps the general level apart from the bus levels, and a bus plays at general times its own', async () => {
    const mix = await load();
    mix.setVolume('general', 50);
    mix.setVolume('sfx', 20);
    expect(mix.volumeOf('music')).toBe(100);
    expect(mix.busShare('sfx')).toBeCloseTo(0.1, 10);
    expect(mix.busShare('music')).toBeCloseTo(0.5, 10);
  });

  it('keeps the mute switches separate from the levels', async () => {
    const mix = await load();
    mix.setVolume('music', 0);
    expect(mix.isMuted('music')).toBe(false);
    mix.setMuted('music', true);
    expect(mix.volumeOf('music')).toBe(0);
    expect(mix.isMuted('music')).toBe(true);
  });

  it('reads the stored levels when a new page starts, and a bad one as the default', async () => {
    const map = store({ 'roots.volume.general': '60', 'roots.volume.music': 'nonsense', 'roots.volume.sfx': '35' });
    const mix = await load();
    expect(mix.volumeOf('general')).toBe(60);
    expect(mix.volumeOf('music')).toBe(100);
    expect(mix.volumeOf('sfx')).toBe(40);
    mix.setVolume('sfx', 10);
    expect(map.get('roots.volume.sfx')).toBe('10');
    const next = await load();
    expect(next.volumeOf('sfx')).toBe(10);
  });

  it('works when the store throws: the level lasts the page only', async () => {
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('quota'); },
    });
    const mix = await load();
    expect(mix.volumeOf('music')).toBe(100);
    expect(mix.setVolume('music', 30)).toBe(30);
    expect(mix.volumeOf('music')).toBe(30);
  });
});

import { describe, expect, it } from 'vitest';
import { SONG_CHAIN, SongChain, type ChainOutput, type SongMode } from '../src/audio/song-chain';
import { REQUIEM_BAR_S, REQUIEM_BLOCKS } from '../src/content/music/requiem';
import { buildTotality } from '../src/sky/totality/chain';
import { requiemLead } from '../src/audio/requiem';
import { requiemFileSeconds } from '../src/content/music/requiem';
import { Rng, hashPath } from '../src/core/rng';

const L = REQUIEM_BLOCKS.map(b => b.seconds);

function rig(mode: SongMode, lengths = L) {
  const starts: { index: number; at: number }[] = [], ramps: { at: number; level: number }[] = [], releases: number[] = [];
  const missing = new Set<number>();
  let t = 0;
  const out: ChainOutput = {
    now: () => t, want() {}, ready: i => !missing.has(i),
    start(index, at) {
      starts.push({ index, at });
      return { ramp: level => ramps.push({ at: t, level }), release: at2 => releases.push(at2) };
    },
  };
  const chain = new SongChain(out, lengths, mode);
  return { chain, starts, ramps, releases, missing, run(until: number, dt = 1 / 30) { while (t < until) { t += dt; chain.update(); } }, get t() { return t; } };
}

describe('the song in blocks', () => {
  it('cuts the whole song on its bars, one block for each checkpoint of the climb', () => {
    const plan = buildTotality((...path) => new Rng(hashPath(1, path)), { x: 128, y: 221, z: 128 });
    expect(REQUIEM_BLOCKS).toHaveLength(plan.checkpoints.length);
    expect(L.reduce((a, b) => a + b, 0)).toBeCloseTo(146 * REQUIEM_BAR_S, 6);
    for (const s of L) expect(s / REQUIEM_BAR_S).toBeCloseTo(Math.round(s / REQUIEM_BAR_S), 6);
  });

  it('skips the encoder delay only where the decoder left it in', () => {
    expect(requiemLead(requiemFileSeconds(3), 3)).toBe(0);
    expect(requiemLead(requiemFileSeconds(3) + 0.05, 3)).toBeCloseTo(0.025, 2);
  });
});

describe('the cave', () => {
  it('plays every block in order and goes round, each on the exact end of the one before', () => {
    const r = rig('loop');
    r.run(2 * 146 * REQUIEM_BAR_S);
    expect(r.starts.slice(0, 20).map(s => s.index)).toEqual([...L.keys(), 0, 1]);
    for (let i = 1; i < r.starts.length; i++) expect(r.starts[i].at - r.starts[i - 1].at).toBeCloseTo(L[r.starts[i - 1].index], 6);
    expect(r.ramps).toEqual([]);
  });

  it('waits for a block that is late and then goes on with it, never from the start', () => {
    const r = rig('loop');
    r.missing.add(1);
    r.run(L[0] + 2);
    expect(r.chain.playing).toBeNull();
    r.missing.clear();
    r.run(L[0] + 3);
    expect(r.starts.map(s => s.index)).toEqual([0, 1]);
  });
});

describe('the climb', () => {
  it('is silent until the first checkpoint', () => {
    const r = rig('climb');
    r.run(5);
    expect(r.starts).toEqual([]);
    r.chain.reach(0);
    r.run(6);
    expect(r.chain.playing).toBe(0);
  });

  it('links the next block without a gap when the checkpoint is reached in time', () => {
    const r = rig('climb');
    r.chain.reach(0);
    r.run(L[0] - 5);
    r.chain.reach(1);
    r.run(L[0] + 1);
    expect(r.starts.map(s => s.index)).toEqual([0, 1]);
    expect(r.starts[1].at - r.starts[0].at).toBeCloseTo(L[0], 6);
    expect(r.ramps).toEqual([]);
  });

  it('comes back up when the checkpoint is reached while the song fades', () => {
    const r = rig('climb');
    r.chain.reach(0);
    r.run(L[0] - SONG_CHAIN.FADE_OUT_S + 1);
    expect(r.chain.fadingOut).toBe(true);
    r.chain.reach(1);
    r.run(L[0] + 1);
    expect(r.ramps.map(x => x.level)).toEqual([0, 1]);
    expect(r.chain.playing).toBe(1);
  });

  it('fades out when the checkpoint is late and starts its block on arrival', () => {
    const r = rig('climb');
    r.chain.reach(0);
    r.run(L[0] + 6);
    expect(r.chain.playing).toBeNull();
    expect(r.starts).toHaveLength(1);
    r.chain.reach(1);
    r.run(L[0] + 7);
    expect(r.starts[1].index).toBe(1);
    expect(r.starts[1].at).toBeGreaterThan(L[0] + 6);
  });

  it('begins again at the checkpoint a fall led back to, and no further', () => {
    const r = rig('climb', [10, 10, 10, 10]);
    r.chain.reach(0); r.run(1); r.chain.reach(1); r.chain.reach(2);
    r.run(40);
    expect(r.starts.map(s => s.index)).toEqual([0, 1, 2]);
    r.chain.reach(1);
    r.run(70);
    expect(r.starts.map(s => s.index)).toEqual([0, 1, 2, 1]);
  });

  it('lets the last block ring to its own end', () => {
    const r = rig('climb');
    r.chain.reach(L.length - 1);
    r.run(20);
    expect(r.ramps).toEqual([]);
    expect(r.releases).toEqual([]);
    expect(r.chain.playing).toBeNull();
  });
});

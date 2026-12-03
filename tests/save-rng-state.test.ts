// The runtime streams' state (RUN-SAVE §3): read out after some draws, set back into a fresh generator, the next draws
// are the ones that followed the save. Pure: no DOM.

import { describe, expect, it } from 'vitest';
import { Rng, RunRandom, RUNTIME_STREAMS } from '../src/core/rng';

describe('runtime stream state', () => {
  it('the seven runtime streams are listed once each', () => {
    expect([...RUNTIME_STREAMS].sort()).toEqual(['drops', 'echo', 'gifts', 'guard', 'hearts', 'loot', 'ai'].sort());
    expect(new Set(RUNTIME_STREAMS).size).toBe(7);
  });

  it('after N draws, a state read out and set into a generator of another root continues the same sequence (each stream)', () => {
    for (const name of RUNTIME_STREAMS) {
      const live = new RunRandom(0xC0FFEE);
      for (let i = 0; i < 137; i++) live.stream(name).u32();
      const words = live.streamState(name);
      expect(words).toHaveLength(4);
      for (const w of words) expect(Number.isInteger(w) && w >= 0 && w <= 0xffffffff).toBe(true);

      const resumed = new RunRandom(12345);
      resumed.setStreamState(name, words);
      for (let i = 0; i < 200; i++) expect(resumed.stream(name).u32(), `${name} draw ${i}`).toBe(live.stream(name).u32());
    }
  });

  it('reading one stream\'s state leaves the others as they were', () => {
    const a = new RunRandom(7), b = new RunRandom(7);
    for (let i = 0; i < 50; i++) { a.stream('drops').u32(); b.stream('drops').u32(); a.stream('ai').u32(); b.stream('ai').u32(); }
    a.streamState('drops');
    for (let i = 0; i < 20; i++) expect(a.stream('ai').u32()).toBe(b.stream('ai').u32());
  });

  it('a standalone generator round-trips its state', () => {
    const r = new Rng(9);
    for (let i = 0; i < 10; i++) r.u32();
    const q = new Rng(1234);
    q.setState(r.state());
    for (let i = 0; i < 30; i++) expect(q.u32()).toBe(r.u32());
  });
});

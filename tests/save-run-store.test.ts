// The run store (docs/design/not-built/progression/RUN-SAVE.md §9.2, §10, §13): the version policy, the in-memory
// store, the refusing IndexedDB paths (no real IndexedDB here: a blocked or missing one reads as empty), and the
// coalesced writer. Storage never throws.

import { describe, expect, it } from 'vitest';
import {
  IndexedDbRunStore,
  MemoryRunStore,
  RUN_STORE_DB,
  RUN_STORE_KEY,
  RUN_STORE_OBJECT,
  RUN_STORE_VERSION,
  classifyStored,
  createRunWriter,
  type RunHeader,
  type RunStore,
  type StoredRun,
} from '../src/save/run-store';

const BUILD = { runVersion: 1, genVersion: 46 };

function header(over: Partial<RunHeader> = {}): RunHeader {
  return {
    runVersion: 1,
    genVersion: 46,
    runId: 'run-a',
    savedAt: 1_700_000_000_000,
    floor: 3,
    seedLabel: 'ABC-123',
    playMs: 60_000,
    ...over,
  };
}

function run(tag: number, over: Partial<RunHeader> = {}): StoredRun {
  return { header: header({ runId: `run-${tag}`, ...over }), bytes: new Uint8Array([tag, tag + 1, tag + 2]) };
}

/** A store whose every answer is a failure, as a broken or refusing storage would give. */
const refusingStore: RunStore = {
  async readHeader() {
    throw new Error('storage is broken');
  },
  async read() {
    throw new Error('storage is broken');
  },
  write() {
    throw new Error('storage is broken');
  },
  async remove() {
    throw new Error('storage is broken');
  },
};

/** A write that stays pending until the test resolves it. Every write is recorded when it starts. */
function gatedStore() {
  const writes: StoredRun[] = [];
  const answers: Array<(ok: boolean) => void> = [];
  const store: RunStore = {
    async readHeader() {
      return null;
    },
    async read() {
      return null;
    },
    write(r: StoredRun) {
      writes.push(r);
      return new Promise<boolean>((resolve) => answers.push(resolve));
    },
    async remove() {
      return true;
    },
  };
  return {
    store,
    writes,
    /** Resolves the oldest write in flight. */
    answer(ok: boolean) {
      const next = answers.shift();
      if (!next) throw new Error('no write in flight');
      next(ok);
    },
    inFlight: () => answers.length,
  };
}

/** Lets pending promise continuations run. */
function settle(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe('classifyStored (RUN-SAVE §9.2)', () => {
  it.each([
    ['same versions', { runVersion: 1, genVersion: 46 }, 'resumable'],
    ['lower run version', { runVersion: 0, genVersion: 46 }, 'discard'],
    ['lower generator version', { runVersion: 1, genVersion: 45 }, 'discard'],
    ['both lower', { runVersion: 0, genVersion: 40 }, 'discard'],
    ['higher run version', { runVersion: 2, genVersion: 46 }, 'readOnly'],
    ['higher generator version', { runVersion: 1, genVersion: 47 }, 'readOnly'],
    ['both higher', { runVersion: 2, genVersion: 47 }, 'readOnly'],
    ['run lower, generator higher (mixed)', { runVersion: 0, genVersion: 47 }, 'readOnly'],
    ['run higher, generator lower (mixed)', { runVersion: 2, genVersion: 40 }, 'readOnly'],
  ] as const)('%s', (_name, stored, expected) => {
    expect(classifyStored(header(stored), BUILD)).toBe(expected);
  });
});

describe('MemoryRunStore', () => {
  it('reads back what was written, header and bytes', async () => {
    const store = new MemoryRunStore();
    expect(await store.read()).toBeNull();
    expect(await store.readHeader()).toBeNull();

    const saved = run(7);
    expect(await store.write(saved)).toBe(true);
    expect(await store.readHeader()).toEqual(saved.header);
    const back = await store.read();
    expect(back?.header).toEqual(saved.header);
    expect(Array.from(back?.bytes ?? [])).toEqual([7, 8, 9]);
  });

  it('keeps its own copy: a change to the written or the read bytes does not reach the store', async () => {
    const store = new MemoryRunStore();
    const saved = run(1);
    await store.write(saved);
    saved.bytes[0] = 99;
    const first = await store.read();
    first!.bytes[0] = 98;
    expect(Array.from((await store.read())!.bytes)).toEqual([1, 2, 3]);
  });

  it('a later write replaces the earlier run (one slot)', async () => {
    const store = new MemoryRunStore();
    await store.write(run(1));
    await store.write(run(2));
    expect((await store.readHeader())?.runId).toBe('run-2');
  });

  it('remove forgets the run', async () => {
    const store = new MemoryRunStore();
    await store.write(run(1));
    expect(await store.remove()).toBe(true);
    expect(await store.read()).toBeNull();
    expect(await store.readHeader()).toBeNull();
  });
});

describe('a store that cannot be reached', () => {
  it('IndexedDbRunStore with no IndexedDB (Node) reads as empty and refuses writes and removes', async () => {
    const store = new IndexedDbRunStore();
    expect(await store.readHeader()).toBeNull();
    expect(await store.read()).toBeNull();
    expect(await store.write(run(1))).toBe(false);
    expect(await store.remove()).toBe(false);
  });

  it('a factory that throws reads as empty and writes return false, without throwing', async () => {
    const store = new IndexedDbRunStore(() => {
      throw new Error('private window');
    });
    await expect(store.readHeader()).resolves.toBeNull();
    await expect(store.read()).resolves.toBeNull();
    await expect(store.write(run(1))).resolves.toBe(false);
    await expect(store.remove()).resolves.toBe(false);
  });

  it('a blocked open reads as empty and refuses writes', async () => {
    const store = new IndexedDbRunStore(() => {
      const request: Record<string, unknown> = {};
      queueMicrotask(() => (request.onblocked as () => void)());
      return { open: () => request } as unknown as IDBFactory;
    });
    await expect(store.read()).resolves.toBeNull();
    await expect(store.write(run(1))).resolves.toBe(false);
  });

  it('an open that fails reads as empty and refuses writes', async () => {
    const store = new IndexedDbRunStore(() => {
      const request: Record<string, unknown> = {};
      queueMicrotask(() => (request.onerror as () => void)());
      return { open: () => request } as unknown as IDBFactory;
    });
    await expect(store.readHeader()).resolves.toBeNull();
    await expect(store.remove()).resolves.toBe(false);
  });

  it('the constants name the database, store, key and version of RUN-SAVE §5', () => {
    expect([RUN_STORE_DB, RUN_STORE_OBJECT, RUN_STORE_KEY, RUN_STORE_VERSION]).toEqual(['the-roots', 'run', 'current', 1]);
  });

  it('the writer never throws when the store does: submit and flush settle', async () => {
    const writer = createRunWriter(refusingStore);
    expect(() => writer.submit(run(1))).not.toThrow();
    await expect(writer.flush()).resolves.toBeUndefined();
  });
});

describe('createRunWriter', () => {
  it('coalesces: five submits during a slow write make exactly two writes, the first and the last', async () => {
    const gate = gatedStore();
    const writer = createRunWriter(gate.store);
    const runs = [1, 2, 3, 4, 5].map((n) => run(n));

    writer.submit(runs[0]);
    for (const r of runs.slice(1)) writer.submit(r);
    expect(gate.writes).toHaveLength(1);
    expect(gate.inFlight()).toBe(1);

    gate.answer(true);
    await settle();
    expect(gate.writes).toHaveLength(2);
    expect(gate.writes[0]).toBe(runs[0]);
    expect(gate.writes[1]).toBe(runs[4]);

    gate.answer(true);
    await writer.flush();
    expect(gate.writes).toHaveLength(2);
    expect(gate.inFlight()).toBe(0);
  });

  it('flush resolves only after the write in flight has finished', async () => {
    const gate = gatedStore();
    const writer = createRunWriter(gate.store);
    writer.submit(run(1));
    let done = false;
    const flushed = writer.flush().then(() => {
      done = true;
    });
    await settle();
    expect(done).toBe(false);
    gate.answer(true);
    await flushed;
    expect(done).toBe(true);
  });

  it('a failed write keeps the pending run: the next flush retries it', async () => {
    const gate = gatedStore();
    const writer = createRunWriter(gate.store);
    const first = run(1);
    writer.submit(first);
    gate.answer(false);
    await settle();
    expect(gate.writes).toHaveLength(1);

    const retry = writer.flush();
    expect(gate.writes).toHaveLength(2);
    expect(gate.writes[1]).toBe(first);
    gate.answer(true);
    await retry;
  });

  it('a failed write keeps the latest run submitted meanwhile, written at the next submit or flush', async () => {
    const gate = gatedStore();
    const writer = createRunWriter(gate.store);
    writer.submit(run(1));
    const latest = run(2);
    writer.submit(latest);
    gate.answer(false);
    await settle();
    expect(gate.writes).toHaveLength(1);

    const retry = writer.flush();
    expect(gate.writes[1]).toBe(latest);
    gate.answer(true);
    await retry;
  });

  it('cancel drops the pending run: only the write in flight lands', async () => {
    const gate = gatedStore();
    const writer = createRunWriter(gate.store);
    const first = run(1);
    writer.submit(first);
    writer.submit(run(2));
    writer.cancel();
    gate.answer(true);
    await writer.flush();
    expect(gate.writes).toEqual([first]);
  });

  it('cancel with nothing pending writes nothing more', async () => {
    const gate = gatedStore();
    const writer = createRunWriter(gate.store);
    writer.cancel();
    await writer.flush();
    expect(gate.writes).toHaveLength(0);
  });

  it('a store whose write throws synchronously is a failed write, not an exception', async () => {
    const writes: StoredRun[] = [];
    const store: RunStore = {
      ...refusingStore,
      write(r: StoredRun) {
        writes.push(r);
        throw new Error('quota');
      },
    };
    const writer = createRunWriter(store);
    const kept = run(1);
    expect(() => writer.submit(kept)).not.toThrow();
    await writer.flush();
    expect(writes).toEqual([kept]);
  });

  it('the writer stores into a MemoryRunStore: the last submitted run is what is read back', async () => {
    const store = new MemoryRunStore();
    const writer = createRunWriter(store);
    writer.submit(run(1));
    writer.submit(run(2));
    await writer.flush();
    expect((await store.readHeader())?.runId).toBe('run-2');
  });
});

describe('createRunWriter: a remove is always the last write (RUN-SAVE §10)', () => {
  /** A store whose write waits for `release`, so a test decides when the write in flight lands. */
  function slowStore() {
    const mem = new MemoryRunStore();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const store: RunStore = {
      readHeader: () => mem.readHeader(),
      read: () => mem.read(),
      async write(r: StoredRun) {
        await gate;
        return mem.write(r);
      },
      remove: () => mem.remove(),
    };
    return { store, mem, release };
  }

  it('remove waits for a write in flight: the stored run is absent after both settle', async () => {
    const slow = slowStore();
    const writer = createRunWriter(slow.store);
    writer.submit(run(1));
    await settle();
    const removed = writer.remove();
    slow.release();
    await expect(removed).resolves.toBe(true);
    expect(await slow.mem.readHeader()).toBeNull();
  });

  it('cancel then remove: the write in flight does not bring the dead run back', async () => {
    const slow = slowStore();
    const writer = createRunWriter(slow.store);
    writer.submit(run(1));
    writer.submit(run(2));
    await settle();
    writer.cancel();
    const removed = writer.remove();
    slow.release();
    await removed;
    expect(await slow.mem.readHeader()).toBeNull();
  });

  it('a write that fails after cancel does not restore the cancelled run for a later flush', async () => {
    const writes: StoredRun[] = [];
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const store: RunStore = {
      ...refusingStore,
      async write(r: StoredRun) {
        writes.push(r);
        if (writes.length === 1) {
          await gate;
          return false;
        }
        return true;
      },
      async remove() {
        return true;
      },
    };
    const writer = createRunWriter(store);
    writer.submit(run(1));
    await settle();
    writer.cancel();
    release();
    await settle();
    await writer.flush();
    expect(writes).toHaveLength(1);
  });

  it('a failed write keeps the pending run (the rule is unchanged without a cancel)', async () => {
    const gate = gatedStore();
    const writer = createRunWriter(gate.store);
    const first = run(1);
    writer.submit(first);
    gate.answer(false);
    await settle();
    const retry = writer.flush();
    expect(gate.writes[1]).toBe(first);
    gate.answer(true);
    await retry;
  });
});

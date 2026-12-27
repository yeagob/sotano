// The run store (docs/design/not-built/progression/RUN-SAVE.md §5, §9.2, §10, §13): one run slot, kept in
// IndexedDB as { header, bytes }, the header plain so the menu can show Continue without decompressing.
// Storage never throws (sotano-persistence, rule 1): a store that cannot be reached reads as empty and
// refuses writes. Pure module: no DOM calls, no three.js. IndexedDB is reached through globalThis, so the
// module loads in Node.

import { canReplayGeneration } from '../core/seed';

export const RUN_STORE_DB = 'the-roots';
export const RUN_STORE_OBJECT = 'run';
export const RUN_STORE_KEY = 'current';
export const RUN_STORE_VERSION = 1;

export type RunHeader = {
  runVersion: number;
  genVersion: number;
  runId: string;
  savedAt: number;
  floor: number;
  seedLabel: string;
  playMs: number;
};

/** The two numbers a run is judged by (RUN-SAVE §9.1); every header of a run carries them. */
export type RunVersions = Pick<RunHeader, 'runVersion' | 'genVersion'>;

export type StoredRun = { header: RunHeader; bytes: Uint8Array };

/** Every method is asynchronous and never throws: a refused answer is null (read) or false (write, remove). */
export interface RunStore {
  readHeader(): Promise<RunHeader | null>;
  read(): Promise<StoredRun | null>;
  write(run: StoredRun): Promise<boolean>;
  remove(): Promise<boolean>;
}

export type RunClass = 'resumable' | 'older' | 'readOnly';

/**
 * RUN-SAVE §9.2. A stored run from a newer build (higher version in either number) is read-only, even when
 * the other number is lower: a mixed run is never destroyed. Only the build's own generator and run schema rebuild a run
 * as it was; an older run is carried into the current world (run-migrate.ts, issue #1283).
 */
export function classifyStored(header: RunVersions, build: RunVersions): RunClass {
  if (header.runVersion > build.runVersion || header.genVersion > build.genVersion) return 'readOnly';
  if (header.runVersion < build.runVersion || !canReplayGeneration(header.genVersion, build.genVersion)) return 'older';
  return 'resumable';
}

function isHeader(value: unknown): value is RunHeader {
  if (typeof value !== 'object' || value === null) return false;
  const h = value as Record<string, unknown>;
  return (
    typeof h.runId === 'string' &&
    typeof h.seedLabel === 'string' &&
    isNumber(h.runVersion) &&
    isNumber(h.genVersion) &&
    isNumber(h.savedAt) &&
    isNumber(h.floor) &&
    isNumber(h.playMs)
  );
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function copyHeader(h: RunHeader): RunHeader {
  return {
    runVersion: h.runVersion,
    genVersion: h.genVersion,
    runId: h.runId,
    savedAt: h.savedAt,
    floor: h.floor,
    seedLabel: h.seedLabel,
    playMs: h.playMs,
  };
}

function copyRun(run: StoredRun): StoredRun {
  return { header: copyHeader(run.header), bytes: new Uint8Array(run.bytes) };
}

/** The in-memory store: tests and the sandbox. It copies what it keeps, so a caller cannot change it later. */
export class MemoryRunStore implements RunStore {
  private saved: StoredRun | null = null;

  async readHeader(): Promise<RunHeader | null> {
    try {
      return this.saved ? copyHeader(this.saved.header) : null;
    } catch {
      return null;
    }
  }

  async read(): Promise<StoredRun | null> {
    try {
      return this.saved ? copyRun(this.saved) : null;
    } catch {
      return null;
    }
  }

  async write(run: StoredRun): Promise<boolean> {
    try {
      this.saved = copyRun(run);
      return true;
    } catch {
      return false;
    }
  }

  async remove(): Promise<boolean> {
    this.saved = null;
    return true;
  }
}

/** Where the IndexedDB factory comes from. Absent or throwing reads as unavailable. */
export type IndexedDbSource = () => IDBFactory | null | undefined;

const globalIndexedDb: IndexedDbSource = () =>
  typeof globalThis.indexedDB === 'undefined' ? null : globalThis.indexedDB ?? null;

/**
 * The IndexedDB store: database 'the-roots' (version 1), object store 'run', one key 'current' holding
 * { header, bytes }. A blocked, failing or missing IndexedDB answers as refused: read null, write false,
 * remove false. Open errors never reject.
 */
export class IndexedDbRunStore implements RunStore {
  private db: IDBDatabase | null = null;
  private opening: Promise<IDBDatabase | null> | null = null;

  constructor(private readonly source: IndexedDbSource = globalIndexedDb) {}

  async readHeader(): Promise<RunHeader | null> {
    const stored = await this.readRecord();
    return stored ? copyHeader(stored.header) : null;
  }

  async read(): Promise<StoredRun | null> {
    const stored = await this.readRecord();
    return stored ? copyRun(stored) : null;
  }

  async write(run: StoredRun): Promise<boolean> {
    try {
      if (!isHeader(run.header) || !(run.bytes instanceof Uint8Array)) return false;
      const record = { header: copyHeader(run.header), bytes: run.bytes };
      return await this.transact<boolean>('readwrite', false, (store, report) => {
        store.put(record, RUN_STORE_KEY);
        report(true);
      });
    } catch {
      return false;
    }
  }

  async remove(): Promise<boolean> {
    try {
      return await this.transact<boolean>('readwrite', false, (store, report) => {
        store.delete(RUN_STORE_KEY);
        report(true);
      });
    } catch {
      return false;
    }
  }

  private async readRecord(): Promise<StoredRun | null> {
    try {
      const value: unknown = await this.transact<unknown>('readonly', null, (store, report) => {
        const request = store.get(RUN_STORE_KEY);
        request.onsuccess = () => report(request.result ?? null);
      });
      return isStored(value) ? value : null;
    } catch {
      return null;
    }
  }

  /**
   * Runs one transaction. `body` issues requests and calls `report` with the value the transaction returns
   * when it completes; an error or an abort returns `refused` instead.
   */
  private async transact<T>(
    mode: IDBTransactionMode,
    refused: T,
    body: (store: IDBObjectStore, report: (value: T) => void) => void,
  ): Promise<T> {
    try {
      const db = await this.open();
      if (!db) return refused;
      return await new Promise<T>((resolve) => {
        let result = refused;
        let tx: IDBTransaction;
        try {
          tx = db.transaction(RUN_STORE_OBJECT, mode);
        } catch {
          resolve(refused);
          return;
        }
        tx.oncomplete = () => resolve(result);
        tx.onabort = () => resolve(refused);
        tx.onerror = () => resolve(refused);
        try {
          body(tx.objectStore(RUN_STORE_OBJECT), (value) => {
            result = value;
          });
        } catch {
          try {
            tx.abort();
          } catch {
            // already finishing: the promise resolves through onabort
          }
          resolve(refused);
        }
      });
    } catch {
      return refused;
    }
  }

  private open(): Promise<IDBDatabase | null> {
    if (this.db) return Promise.resolve(this.db);
    if (!this.opening) {
      this.opening = this.openNew().then((db) => {
        this.opening = null;
        this.db = db;
        return db;
      });
    }
    return this.opening;
  }

  private openNew(): Promise<IDBDatabase | null> {
    let request: IDBOpenDBRequest | null = null;
    try {
      request = this.source()?.open(RUN_STORE_DB, RUN_STORE_VERSION) ?? null;
    } catch {
      request = null;
    }
    if (!request) return Promise.resolve(null);
    const req = request;
    return new Promise<IDBDatabase | null>((resolve) => {
      let abandoned = false;
      req.onupgradeneeded = () => {
        try {
          const db = req.result;
          if (!db.objectStoreNames.contains(RUN_STORE_OBJECT)) db.createObjectStore(RUN_STORE_OBJECT);
        } catch {
          // the open then fails or is refused; reads and writes answer as refused
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        if (abandoned) {
          try {
            db.close();
          } catch {
            // nothing else to do: the connection is unused
          }
          return;
        }
        db.onversionchange = () => {
          try {
            db.close();
          } catch {
            // already closed
          }
          if (this.db === db) this.db = null;
        };
        resolve(db);
      };
      req.onerror = () => resolve(null);
      req.onblocked = () => {
        abandoned = true;
        resolve(null);
      };
    });
  }
}

function isStored(value: unknown): value is StoredRun {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return isHeader(v.header) && v.bytes instanceof Uint8Array;
}

/** Coalesced writes (RUN-SAVE §10): at most one write in flight; a newer snapshot replaces a pending one. */
export interface RunWriter {
  /** Queues a snapshot. Replaces any pending one and starts a write when none is in flight. */
  submit(run: StoredRun): void;
  /** Resolves when nothing is in flight. A run pending after a failed write is retried once here. */
  flush(): Promise<void>;
  /** Drops the pending snapshot (a death, or a new run before a delete). A write in flight still lands. */
  cancel(): void;
  /**
   * Drops the pending snapshot, waits for the write in flight to settle, then deletes the stored run, so the delete is
   * always the last write. Never throws; resolves with the store's answer (false when it refused).
   */
  remove(): Promise<boolean>;
}

export function createRunWriter(store: RunStore): RunWriter {
  let pending: StoredRun | null = null;
  let running: Promise<void> | null = null;
  // Bumped by cancel: a write that was in flight when its run was cancelled must not restore that run on failure.
  let epoch = 0;

  // A failed write stops the drain and leaves the latest pending run (or the failed one) for the next submit
  // or flush: no retry loop, so a refusing store is not hammered.
  const drain = async (): Promise<void> => {
    while (pending !== null) {
      const next: StoredRun = pending;
      const sentAt = epoch;
      pending = null;
      let ok = false;
      try {
        ok = await store.write(next);
      } catch {
        ok = false;
      }
      if (!ok) {
        if (sentAt === epoch) pending ??= next;
        return;
      }
    }
  };
  const cancel = (): void => {
    epoch++;
    pending = null;
  };

  const start = (): Promise<void> => {
    if (running === null) {
      running = drain().finally(() => {
        running = null;
      });
    }
    return running;
  };

  return {
    submit(run: StoredRun): void {
      pending = run;
      void start();
    },
    async flush(): Promise<void> {
      if (running === null && pending !== null) void start();
      while (running !== null) await running;
    },
    cancel,
    async remove(): Promise<boolean> {
      cancel();
      while (running !== null) await running;
      try {
        return await store.remove();
      } catch {
        return false;
      }
    },
  };
}

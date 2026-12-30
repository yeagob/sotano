import { decodeRunSnapshot } from './run-snapshot-parse';
import type { RunSnapshot } from './run-snapshot';
import type { RunHeader } from './run-store';

export const CRITICAL_RUN_KEY = 'the-roots.critical-run';
export const CRITICAL_RUN_MAX_CHARS = 1_500_000;
export interface CriticalRunStore {
  read(): string | null;
  write(text: string): void;
  clear(expected?: string): void;
}
export function browserCriticalRunStore(): CriticalRunStore {
  return {
    read() { try { return localStorage.getItem(CRITICAL_RUN_KEY); } catch { return null; } },
    write(text) {
      if (text.length > CRITICAL_RUN_MAX_CHARS) return;
      try { localStorage.setItem(CRITICAL_RUN_KEY, text); } catch { }
    },
    clear(expected) {
      try {
        if (expected === undefined || localStorage.getItem(CRITICAL_RUN_KEY) === expected) localStorage.removeItem(CRITICAL_RUN_KEY);
      } catch { }
    },
  };
}

export function readCriticalHeader(store: CriticalRunStore): RunHeader | null {
  try {
    const text=store.read();
    if (!text || text.length>CRITICAL_RUN_MAX_CHARS) return null;
    const h=JSON.parse(text)?.header;
    if (!h || typeof h.runId!=='string' || typeof h.seedLabel!=='string' ||
        ![h.runVersion,h.genVersion,h.savedAt,h.floor,h.playMs].every(Number.isFinite)) return null;
    return { runVersion:h.runVersion, genVersion:h.genVersion, runId:h.runId, seedLabel:h.seedLabel, savedAt:h.savedAt, floor:h.floor, playMs:h.playMs };
  } catch { return null; }
}

export function readCriticalRun(store: CriticalRunStore): {text:string;snapshot:RunSnapshot} | null {
  try {
    const text=store.read();
    if (!text || text.length>CRITICAL_RUN_MAX_CHARS) return null;
    const snapshot=decodeRunSnapshot(text);
    return snapshot ? {text,snapshot} : null;
  } catch { return null; }
}

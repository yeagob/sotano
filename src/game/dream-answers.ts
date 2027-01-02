import { DREAM_QUESTION_BEINGS, DREAM_QUESTION_GENERAL, DREAM_QUESTIONS, type DreamPick, type DreamQuestionCopy, type DreamQuestionId } from '../content/dream-questions';
import { EN_DREAM_QUESTIONS } from '../i18n/locales/dream-questions.en';
import { ES_DREAM_QUESTIONS } from '../i18n/locales/dream-questions.es';
import { egoLocale } from '../ego/dialogue/protocol';

export const DREAM_ANSWERS_KEY = 'the-roots.dream-answers';
export const DREAM_ANSWERS_MAX = 80;
export const DREAM_TEXT_MAX = 140;
export const DREAM_SKIPS_TO_CHOICE = 3;
const VERSION = 1;

export type DreamEntry =
  | { readonly q: DreamQuestionId }
  | { readonly q: DreamQuestionId; readonly text: string }
  | { readonly q: DreamQuestionId; readonly pick: DreamPick };
export interface DreamRecord { readonly v: 1; readonly choice: boolean; readonly entries: readonly DreamEntry[] }
export type DreamStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export interface DreamAsk { readonly id: DreamQuestionId; readonly choice: boolean }

const ids: ReadonlySet<string> = new Set(DREAM_QUESTIONS);
const beings: ReadonlySet<string> = new Set(DREAM_QUESTION_BEINGS);
const empty = (): DreamRecord => ({ v: VERSION, choice: false, entries: [] });
const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
export const answered = (e: DreamEntry): boolean => 'text' in e || 'pick' in e;

export const dreamQuestion = (locale: string, id: DreamQuestionId): DreamQuestionCopy =>
  (egoLocale(locale) === 'es' ? ES_DREAM_QUESTIONS : EN_DREAM_QUESTIONS)[id];

export function cleanDreamText(raw: string): string {
  const plain = raw.replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, ' ').replace(/\s+/g, ' ').trim();
  return [...plain].slice(0, DREAM_TEXT_MAX).join('').trim();
}

function cleanEntry(raw: unknown): DreamEntry | null {
  if (!isRecord(raw) || typeof raw.q !== 'string' || !ids.has(raw.q)) return null;
  const q = raw.q as DreamQuestionId;
  const text = typeof raw.text === 'string' ? cleanDreamText(raw.text) : '';
  if (text) return { q, text };
  if (raw.pick === 0 || raw.pick === 1 || raw.pick === 2 || raw.pick === 3) return { q, pick: raw.pick };
  return { q };
}

export function decodeDreamRecord(raw: string | null): DreamRecord | null {
  if (raw === null) return empty();
  let o: unknown;
  try { o = JSON.parse(raw); } catch { return empty(); }
  if (!isRecord(o) || typeof o.v !== 'number') return empty();
  if (o.v > VERSION) return null;
  const entries = (Array.isArray(o.entries) ? o.entries : []).flatMap(e => cleanEntry(e) ?? []).slice(-DREAM_ANSWERS_MAX);
  return { v: VERSION, choice: o.choice === true, entries };
}

export function questionSource(source: string): DreamQuestionId | null {
  const id = source.replace(/^(?:(?:explosion|enemy|item):)+/, '').replace(/^procrastination-[bc]$/, 'procrastination');
  return beings.has(id) ? id as DreamQuestionId : null;
}

export function nextDreamQuestion(record: DreamRecord, source: string): DreamAsk {
  const own = questionSource(source);
  const last = new Map(record.entries.map((e, i) => [e.q, i]));
  const pool: readonly DreamQuestionId[] = own ? [own, ...DREAM_QUESTION_GENERAL] : DREAM_QUESTION_GENERAL;
  const fresh = pool.find(q => !last.has(q));
  const id = fresh ?? pool.reduce((a, b) => last.get(b)! < last.get(a)! ? b : a);
  return { id, choice: record.choice };
}

export function withDreamEntry(record: DreamRecord, entry: DreamEntry): DreamRecord {
  const entries = [...record.entries, entry].slice(-DREAM_ANSWERS_MAX);
  const recent = entries.slice(-DREAM_SKIPS_TO_CHOICE);
  const skipped = recent.length === DREAM_SKIPS_TO_CHOICE && !recent.some(answered);
  return { v: VERSION, choice: record.choice || skipped, entries };
}

export function createDreamAnswers(storage: () => DreamStorage | null) {
  const read = (): DreamRecord | null => {
    try { return decodeDreamRecord(storage()?.getItem(DREAM_ANSWERS_KEY) ?? null); } catch { return empty(); }
  };
  const add = (entry: DreamEntry) => {
    const record = read();
    if (!record) return;
    try { storage()?.setItem(DREAM_ANSWERS_KEY, JSON.stringify(withDreamEntry(record, entry))); } catch { return; }
  };
  return {
    record: () => read() ?? empty(),
    next: (source: string) => nextDreamQuestion(read() ?? empty(), source),
    write(q: DreamQuestionId, raw: string): boolean {
      const text = cleanDreamText(raw);
      if (!text) return false;
      add({ q, text });
      return true;
    },
    pick: (q: DreamQuestionId, pick: DreamPick) => add({ q, pick }),
    skip: (q: DreamQuestionId) => add({ q }),
    clear(): boolean {
      try { storage()?.removeItem(DREAM_ANSWERS_KEY); return true; } catch { return false; }
    },
  };
}
export type DreamAnswers = ReturnType<typeof createDreamAnswers>;

import { EGO_BEAT_COUNT, EGO_VERSION, isRecord, type EgoChoiceIndex, type EgoScript } from './protocol';

/** Only the last local branch matters. The user's answers are not telemetry or sent to the server. */
export interface EgoSnapshot { readonly version: 1; readonly next: number; readonly previous: EgoChoiceIndex | null }
export type EgoView =
  | { kind: 'choice'; step: number; line: string; question: string; labels: readonly [string, string] }
  | { kind: 'closing'; line: string }
  | { kind: 'done' };

const start = (): EgoSnapshot => ({ version: EGO_VERSION, next: 0, previous: null });

export function decodeEgoSnapshot(raw: unknown): EgoSnapshot | null {
  if (!isRecord(raw) || raw.version !== EGO_VERSION || typeof raw.next !== 'number' ||
      !Number.isSafeInteger(raw.next) || raw.next < 0 || raw.next > EGO_BEAT_COUNT + 1 ||
      (raw.previous !== 0 && raw.previous !== 1 && raw.previous !== null) ||
      (raw.next === 0) !== (raw.previous === null)) {
    return null;
  }
  return { version: EGO_VERSION, next: raw.next, previous: raw.previous };
}

export function createEgoDialogue(script: EgoScript, raw?: unknown) {
  let current = decodeEgoSnapshot(raw) ?? start();
  return {
    snapshot: () => ({ ...current }),
    view(): EgoView {
      const i = current.next;
      if (i > EGO_BEAT_COUNT) {
        return { kind: 'done' };
      }
      const reply = i > 0 && current.previous !== null ? script.beats[i - 1].choices[current.previous].reply : '';
      const addReply = (line: string) => reply ? `${reply} ${line}` : line;
      if (i === EGO_BEAT_COUNT) {
        return { kind: 'closing', line: addReply(script.closing) };
      }
      const beat = script.beats[i];
      return { kind: 'choice', step: i + 1, line: addReply(beat.line), question: beat.question, labels: [beat.choices[0].label, beat.choices[1].label] };
    },
    choose(choice: EgoChoiceIndex): boolean {
      if (current.next >= EGO_BEAT_COUNT || (choice !== 0 && choice !== 1)) {
        return false;
      }
      current = { ...current, next: current.next + 1, previous: choice };
      return true;
    },
    finish(): boolean {
      if (current.next !== EGO_BEAT_COUNT) {
        return false;
      }
      current = { ...current, next: current.next + 1 };
      return true;
    },
  };
}

// The narrative and score mark the same clock, seconds after the physical leap started the ride.
import type { MessageKey } from '../../i18n';
import { CARD_AT } from './ascension';

export const FINALE_LINES = [
  { at: CARD_AT, key: 'sun.finale.together' },
  { at: CARD_AT + 3.2, key: 'sun.finale.thanks' },
  { at: CARD_AT + 6.5, key: 'sun.finale.carry' },
  { at: CARD_AT + 9.6, key: 'sun.finale.share' },
] as const satisfies readonly { readonly at: number; readonly key: MessageKey }[];

export const FINALE_READY = CARD_AT + 14.5;

export function finaleFrame(elapsed: number) {
  const count = FINALE_LINES.filter(line => elapsed >= line.at).length;
  return { count, ready: elapsed >= FINALE_READY };
}

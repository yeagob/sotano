import type { MessageKey } from '../../i18n';
import type { PresenceId } from './index';

/** A request from the depths (REQUESTS.md, decided): one thing the presence asks the player to do in the real world, shown
 *  on the consent card beside the exchange. The exchange still completes only on the card's own answer (Give or Keep);
 *  the request adds a line of text and an alternative, and nothing else. Every physical request has an alternative, and
 *  a request is never urgent or timed on the card. */
export type RequestKind = 'breathe' | 'still' | 'write' | 'draw';

export interface PresenceRequest {
  kind: RequestKind;
  /** What the presence asks, one sentence. */
  ask: MessageKey;
  /** The alternative the card always names: a seated or quiet way, or saying it in the head. */
  alt: MessageKey;
}

/** The request lines on the cards. The Child asks to draw on its build card, and the Elder asks to be still on its choice
 *  card (proposed, pending owner ruling). The Gardener asks for nothing in the real world (owner's ruling of 2026-12-02:
 *  its breathing line is removed). None of them has an idle window or a follow-up question. */
export const PRESENCE_REQUEST: Partial<Record<PresenceId, PresenceRequest>> = {
  child: { kind: 'draw', ask: 'request.draw', alt: 'request.draw.alt' },
  elder: { kind: 'still', ask: 'request.still', alt: 'request.still.alt' },
};

export function requestOf(id: PresenceId): PresenceRequest | undefined {
  return PRESENCE_REQUEST[id];
}

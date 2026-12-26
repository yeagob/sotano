import type { MessageKey } from '../../i18n';
import type { OuterLandmarkKey } from '../../world/outer-landmark';
import type { RoomPresence } from './index';

export const RESIDENT = 'resident';

export type HomeAnchor =
  | { readonly by: 'anchor'; readonly id: string }
  | { readonly by: 'entrance'; readonly inward: number }
  | { readonly by: 'plan'; readonly u: number; readonly v: number };

export interface CastleHome {
  readonly id: RoomPresence;
  readonly castle: OuterLandmarkKey;
  readonly near: HomeAnchor;
  readonly roam: number;
  readonly pace: number;
  readonly greeting: readonly MessageKey[];
}

export const CASTLE_HOMES: readonly CastleHome[] = [
  { id: 'gardener', castle: 'port', near: { by: 'anchor', id: 'port:south-gardener' }, roam: 7, pace: 0.7, greeting: ['presence.gardener.1', 'presence.gardener.2'] },
  { id: 'mender', castle: 'port', near: { by: 'anchor', id: 'port:south-potter' }, roam: 7, pace: 0.8, greeting: [] },
  { id: 'child', castle: 'port', near: { by: 'entrance', inward: 0 }, roam: 12, pace: 1.3, greeting: ['presence.child.1'] },
  { id: 'elder', castle: 'mountain', near: { by: 'anchor', id: 'mountain:2:4' }, roam: 8, pace: 0.6, greeting: [] },
  { id: 'cartographer', castle: 'mountain', near: { by: 'entrance', inward: 5 }, roam: 9, pace: 0.9, greeting: ['presence.cartographer.1', 'presence.cartographer.2'] },
  { id: 'listener', castle: 'ice', near: { by: 'plan', u: 0.35, v: 0.45 }, roam: 9, pace: 0.7, greeting: ['presence.listener.1', 'presence.listener.2'] },
  { id: 'echo', castle: 'ice', near: { by: 'plan', u: 0.7, v: 0.35 }, roam: 9, pace: 0.9, greeting: ['presence.echo.hint'] },
  { id: 'boundary', castle: 'ice', near: { by: 'plan', u: 0.6, v: 0.72 }, roam: 6, pace: 0.5, greeting: [] },
  { id: 'trickster', castle: 'desert', near: { by: 'anchor', id: 'desert:gallery-1' }, roam: 8, pace: 1.1, greeting: ['presence.trickster.2'] },
  { id: 'wanderer', castle: 'desert', near: { by: 'anchor', id: 'desert:gallery-4' }, roam: 10, pace: 1.5, greeting: [] },
];

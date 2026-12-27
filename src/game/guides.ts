import type { RoomPresence } from '../content/presences';
import type { MessageKey } from '../i18n';
import { OUTER_LANDMARK_KEYS, type OuterLandmarkKey, type OuterLandmarks } from '../world/outer-landmark';
import type { HomeSite } from '../world/presence-homes';
import type { PlaceId } from './home-meetings';
import type { CompassBearing } from './prescience-compass';

export const GUIDES: ReadonlySet<RoomPresence> = new Set<RoomPresence>(['child', 'cartographer', 'listener', 'trickster']);

export interface GuidePlace { readonly id: PlaceId; readonly castle: boolean; readonly x: number; readonly z: number }
export interface WayCue { readonly id: PlaceId; readonly bearing: CompassBearing }
interface Known {
  readonly entered: ReadonlySet<PlaceId>;
  readonly met: ReadonlySet<PlaceId>;
  readonly ways: readonly PlaceId[];
}

export const isCastle = (id: PlaceId): id is OuterLandmarkKey => (OUTER_LANDMARK_KEYS as readonly string[]).includes(id);
export const placeName = (id: PlaceId): MessageKey => (isCastle(id) ? `map.prescience.${id}` : `map.place.${id}`) as MessageKey;

export function guidePlaces(plans: OuterLandmarks | undefined, homes: readonly HomeSite[]): GuidePlace[] {
  return [
    ...OUTER_LANDMARK_KEYS.flatMap(id => plans?.[id] ? [{ id, castle: true, x: plans[id]!.entrance.x, z: plans[id]!.entrance.z }] : []),
    ...homes.map(h => ({ id: h.id, castle: false, x: h.at.x, z: h.at.z })),
  ];
}

const arrived = (id: PlaceId, k: Pick<Known, 'entered' | 'met'>) => isCastle(id) ? k.entered.has(id) : k.met.has(id);

export function nextWay(from: { x: number; z: number }, places: readonly GuidePlace[], k: Known & { castles: boolean; guide?: RoomPresence }): GuidePlace | null {
  const free = places.filter(p => p.id !== k.guide && !arrived(p.id, k) && !k.ways.includes(p.id));
  const far = (p: GuidePlace) => Math.hypot(p.x - from.x, p.z - from.z);
  const nearest = (list: GuidePlace[]) => list.reduce<GuidePlace | null>((best, p) => !best || far(p) < far(best) ? p : best, null);
  return (k.castles ? nearest(free.filter(p => p.castle)) : null) ?? nearest(free.filter(p => !p.castle));
}

export function followedWay(k: Known): PlaceId | null {
  for (let i = k.ways.length - 1; i >= 0; i--) if (!arrived(k.ways[i], k)) return k.ways[i];
  return null;
}

export function castleEntered(plans: OuterLandmarks | undefined, surfaceY: number, at: { x: number; y: number; z: number }): OuterLandmarkKey | null {
  return OUTER_LANDMARK_KEYS.find(key => {
    const s = plans?.[key]?.structure;
    return !!s && at.x >= s.x0 && at.x < s.x1 + 1 && at.z >= s.z0 && at.z < s.z1 + 1 && at.y >= surfaceY + s.d0 - 1 && at.y <= surfaceY + s.d1 + 1;
  }) ?? null;
}

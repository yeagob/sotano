import { MAT } from '../content/materials';
import type { PresenceHome } from './presence-homes';

/** Integer, inclusive world bounds. d is a cell offset from SURFACE_Y; -1 in at() leaves base terrain alone. */
export interface Structure {
  readonly key: string;
  readonly x0: number; readonly x1: number;
  readonly z0: number; readonly z1: number;
  readonly d0: number; readonly d1: number;
  at(x: number, d: number, z: number, ground: number): number;
}

export const OUTER_LANDMARK_KEYS = ['port', 'desert', 'mountain', 'ice'] as const;
export const JOURNEY_ID = 'journey';
export const JOURNEY_ANCHOR = 'desert:journey';
export type OuterLandmarkKey = (typeof OUTER_LANDMARK_KEYS)[number];

export interface LandmarkPoint { readonly x: number; readonly z: number; readonly d: number }
/** Keep these IDs stable for a generator version. Coordinates describe a dry supported cell, not a model. */
export interface ChestAnchor extends LandmarkPoint { readonly id: string; readonly keys: 1 | 2 | 3 }
export interface PracticeAnchor extends LandmarkPoint { readonly id: string; readonly item: string }
/** x is the lowest X of the one-tile kitchen or the two-tile laboratory; both native models face +Z. */
export interface StationAnchor extends LandmarkPoint { readonly id: string; readonly kind: 'kitchen' | 'laboratory' }
export const stationWidth = (kind: StationAnchor['kind']): number => kind === 'laboratory' ? 2 : 1;
export interface OuterLandmarkPlan {
  readonly structure: Structure;
  readonly chests: readonly ChestAnchor[];
  readonly entrance: LandmarkPoint;
  readonly reward?: PracticeAnchor;
  readonly stations?: readonly StationAnchor[];
  /** Optional, a deliberately secured entrance's bottom barrier block. */
  readonly gate?: LandmarkPoint;
}
export type OuterLandmarks = Readonly<Partial<Record<OuterLandmarkKey, OuterLandmarkPlan>>>;

export interface OuterLandmarkContext {
  readonly seed: number;
  readonly cx: number;
  readonly cz: number;
  readonly village: Readonly<{ x: number; z: number }>;
  readonly temple: Readonly<{ x: number; z: number; floor: number }>;
  /** Height relative to SURFACE_Y, sampled without landmarks. Safe during construction. */
  ground(x: number, z: number): number;
}

export interface LandmarkHomes { readonly homes: readonly PresenceHome[]; readonly camp?: Structure }
export type OuterLandmarkFactory = (ctx: OuterLandmarkContext) => OuterLandmarks & { readonly presences?: LandmarkHomes };

const cellKey = ({ x, d, z }: LandmarkPoint) => `${x},${d},${z}`;
export const isOuterAnchorId = (id: string) => /^(port|desert|mountain|ice):[a-z0-9][a-z0-9:-]{0,62}$/.test(id);

/** Returns canonical, validated plans so terrain painting and gameplay always agree on the same cells. */
export function overlapStructures(a: Structure, b: Structure): boolean {
  return a.x0 <= b.x1 && a.x1 >= b.x0 && a.z0 <= b.z1 && a.z1 >= b.z0 && a.d0 <= b.d1 && a.d1 >= b.d0;
}
export function ownOuterLandmarks(plans: OuterLandmarks): OuterLandmarks {
  const result: Partial<Record<OuterLandmarkKey, OuterLandmarkPlan>> = {};
  const usedCells = new Set<string>(), ids = new Set<string>();
  for (const zone of OUTER_LANDMARK_KEYS) {
    const plan = plans[zone];
    if (!plan) continue;
    const chests = [...plan.chests].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    const s = plan.structure;
    if (![s.x0,s.x1,s.z0,s.z1,s.d0,s.d1].every(Number.isInteger) || s.x0 > s.x1 || s.z0 > s.z1 || s.d0 > s.d1) {
      throw new Error(`Invalid outer landmark bounds: ${zone}`);
    }
    for (const other of Object.values(result)) {
      if (overlapStructures(s, other.structure)) throw new Error(`Overlapping landmarks: ${s.key}, ${other.structure.key}`);
    }
    const cells = new Map<number, number>();
    const sz = s.z1 - s.z0 + 1, nd = s.d1 - s.d0 + 1;
    const local = (x: number, d: number, z: number) => ((x - s.x0) * sz + z - s.z0) * nd + d - s.d0;
    for (const a of chests) {
      const k = cellKey(a);
      if (!a.id.startsWith(zone + ':') || !isOuterAnchorId(a.id) || ids.has(a.id) || usedCells.has(k) ||
          ![a.x, a.d, a.z].every(Number.isInteger) || a.x < s.x0 || a.x > s.x1 ||
          a.z < s.z0 || a.z > s.z1 || a.d < s.d0 || a.d > s.d1 || ![1, 2, 3].includes(a.keys)) {
        throw new Error(`Invalid or duplicated landmark chest: ${a.id} at ${k}`);
      }
      ids.add(a.id); usedCells.add(k); cells.set(local(a.x, a.d, a.z), MAT.chest);
    }
    const reward = plan.reward;
    if (reward) {
      const k = cellKey(reward);
      if (!reward.id.startsWith(zone + ':') || !isOuterAnchorId(reward.id) || ids.has(reward.id) || usedCells.has(k) ||
          ![reward.x, reward.d, reward.z].every(Number.isInteger) || !reward.item) {
        throw new Error(`Invalid or duplicated landmark reward: ${reward.id} at ${k}`);
      }
      ids.add(reward.id); usedCells.add(k);
    }
    for (const a of plan.stations ?? []) {
      if (!a.id.startsWith(zone + ':') || !isOuterAnchorId(a.id) || ids.has(a.id) ||
          ![a.x, a.d, a.z].every(Number.isInteger) || a.d < s.d0 || a.d > s.d1 || a.z < s.z0 || a.z > s.z1 ||
          (a.kind !== 'laboratory' && a.kind !== 'kitchen')) throw new Error(`Invalid outer station: ${a.id}`);
      ids.add(a.id);
      const material = a.kind === 'laboratory' ? MAT.alembic : MAT.kitchen;
      for (let dx = 0; dx < stationWidth(a.kind); dx++) {
        const x = a.x + dx, k = cellKey({ x, d: a.d, z: a.z });
        if (x < s.x0 || x > s.x1 || usedCells.has(k)) throw new Error(`Invalid outer station footprint: ${a.id} at ${k}`);
        usedCells.add(k);
        cells.set(local(x, a.d, a.z), material);
      }
    }
    const structure: Structure = {
      ...s, at: (x, d, z, ground) => x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1 && d >= s.d0 && d <= s.d1
        ? cells.get(local(x, d, z)) ?? s.at(x, d, z, ground) : s.at(x, d, z, ground),
    };
    result[zone] = { ...plan, structure, chests };
  }
  return result;
}

export function* outerChestAnchors(plans?: OuterLandmarks): Iterable<ChestAnchor> {
  if (!plans) return;
  for (const key of OUTER_LANDMARK_KEYS) yield* plans[key]?.chests ?? [];
}

export function* outerPracticeAnchors(plans?: OuterLandmarks): Iterable<PracticeAnchor> {
  if (!plans) return;
  for (const key of OUTER_LANDMARK_KEYS) {
    const reward = plans[key]?.reward;
    if (reward) yield reward;
  }
}

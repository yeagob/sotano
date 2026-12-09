import { MAT } from '../content/materials';

/** Integer, inclusive world bounds. d is a cell offset from SURFACE_Y; -1 in at() leaves base terrain alone. */
export interface Structure {
  readonly key: string;
  readonly x0: number; readonly x1: number;
  readonly z0: number; readonly z1: number;
  readonly d0: number; readonly d1: number;
  at(x: number, d: number, z: number, ground: number): number;
}

export const OUTER_LANDMARK_KEYS = ['port', 'desert', 'mountain', 'ice'] as const;
export type OuterLandmarkKey = (typeof OUTER_LANDMARK_KEYS)[number];

export interface LandmarkPoint { readonly x: number; readonly z: number; readonly d: number }
/** Keep these IDs stable for a generator version. Coordinates describe a dry supported cell, not a model. */
export interface ChestAnchor extends LandmarkPoint { readonly id: string; readonly keys: 1 | 2 | 3 }
export interface OuterLandmarkPlan {
  readonly structure: Structure;
  readonly chests: readonly ChestAnchor[];
  readonly entrance: LandmarkPoint;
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

export type OuterLandmarkFactory = (ctx: OuterLandmarkContext) => OuterLandmarks;

const cellKey = ({ x, d, z }: LandmarkPoint) => `${x},${d},${z}`;
export const isOuterChestId = (id: string) => /^(port|desert|mountain|ice):[a-z0-9][a-z0-9:-]{0,62}$/.test(id);

/** Returns canonical, validated plans so terrain painting and gameplay always agree on the same cells. */
export function ownOuterLandmarks(plans: OuterLandmarks): OuterLandmarks {
  const result: Partial<Record<OuterLandmarkKey, OuterLandmarkPlan>> = {};
  const usedCells = new Set<string>(), ids = new Set<string>();
  for (const zone of OUTER_LANDMARK_KEYS) {
    const plan = plans[zone];
    if (!plan) continue;
    const chests = [...plan.chests].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    const s = plan.structure;
    const cells = new Set<number>();
    const sz = s.z1 - s.z0 + 1, nd = s.d1 - s.d0 + 1;
    const local = (x: number, d: number, z: number) => ((x - s.x0) * sz + z - s.z0) * nd + d - s.d0;
    for (const a of chests) {
      const k = cellKey(a);
      if (!a.id.startsWith(zone + ':') || !isOuterChestId(a.id) || ids.has(a.id) || usedCells.has(k) ||
          ![a.x, a.d, a.z].every(Number.isInteger) || a.x < s.x0 || a.x > s.x1 ||
          a.z < s.z0 || a.z > s.z1 || a.d < s.d0 || a.d > s.d1 || ![1, 2, 3].includes(a.keys)) {
        throw new Error(`Invalid or duplicated landmark chest: ${a.id} at ${k}`);
      }
      ids.add(a.id); usedCells.add(k); cells.add(local(a.x, a.d, a.z));
    }
    const structure: Structure = { ...s, at: (x, d, z, ground) => x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1 && d >= s.d0 && d <= s.d1 && cells.has(local(x, d, z)) ? MAT.chest : s.at(x, d, z, ground) };
    result[zone] = { structure, chests, entrance: plan.entrance };
  }
  return result;
}

export function* outerChestAnchors(plans?: OuterLandmarks): Iterable<ChestAnchor> {
  if (!plans) return;
  for (const key of OUTER_LANDMARK_KEYS) yield* plans[key]?.chests ?? [];
}

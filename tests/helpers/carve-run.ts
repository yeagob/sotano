// Builds a run's world floor by floor, the way Game.newRun and Game.carve do, without the DOM: the rock, the sea and
// the mountains first, then each floor carved in turn. Lets a test carve some floors, play, then carve the rest.

import { ENEMY_BUDGET } from '../../src/content/enemies';
import { ITEMS, branchMobilityItems } from '../../src/content/items';
import { ROOM_TEMPLATES } from '../../src/content/rooms';
import type { RootsCurve } from '../../src/content/tables/roots-mastery';
import { RunRandom } from '../../src/core/rng';
import { ItemPools } from '../../src/items/pool';
import { carveFloor, createDungeonWorld, floorFingerprint, pedestalSlots, planDungeon, type DungeonPlan, type FloorResult } from '../../src/world/floor';
import type { VoxelWorld } from '../../src/world/world';

export interface CarveRun {
  rr: RunRandom;
  dungeon: DungeonPlan;
  rootsCurve?: RootsCurve;
  pools: ItemPools;
  w: VoxelWorld;
  /** The carved floors, by floor index. */
  floors: FloorResult[];
  /** Each carved floor's fingerprint, taken right after its carve (RUN-SAVE §9.3). */
  fingerprints: number[];
}

/** The run's world before any floor is carved (the same steps as `buildRun` in helpers.ts). */
export function startRun(root: number, genVersion?: number, rootsCurve?: RootsCurve, branchOnly = true, wallSlideOnly = branchOnly): CarveRun {
  const rr = new RunRandom(root, genVersion);
  const dungeon = planDungeon(rr);
  const pools = new ItemPools(branchMobilityItems(ITEMS, branchOnly, wallSlideOnly));
  pools.reserve(pedestalSlots(dungeon), rr.fork('reserve'));
  const w = createDungeonWorld(rr, dungeon);
  return { rr, dungeon, rootsCurve, pools, w, floors: [], fingerprints: [] };
}

/** Carves floor k (the next one in order) and records its fingerprint. */
export function carveNext(run: CarveRun, k: number): void {
  const f = carveFloor(run.w, run.rr, k, run.dungeon.plans[k], {
    templates: ROOM_TEMPLATES,
    pedestalItem: room => run.pools.reservedFor(String(room)) ?? null,
    enemies: ENEMY_BUDGET,
    rootsCurve: run.rootsCurve,
  });
  run.floors[k] = f;
  run.fingerprints[k] = floorFingerprint(run.w, k);
}

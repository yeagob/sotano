import { TREE_STORIES } from './tree';

export const TREE_WAKE_GENERATION = 67;

export function wakesAtTree(version: number): boolean {
  return version >= TREE_WAKE_GENERATION;
}

export interface TreeFoot { readonly cx: number; readonly cz: number; readonly base: number }
export interface GroundProbe {
  readonly firm: (x: number, y: number, z: number) => boolean;
  readonly open: (x: number, y: number, z: number) => boolean;
}
export interface TreeWakeView { readonly at: readonly [number, number, number]; readonly yaw: number; readonly pitch: number }

const TRUNK = TREE_STORIES[0].r;
const DISTANCES = [22, 18, 26, 14, 30, 10];
const DOORS = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
const ROOM = 2;
const HEAD = 4;
const PITCH = 0.35;

export function treeWakeView(tree: TreeFoot, ground: GroundProbe): TreeWakeView | null {
  for (const distance of DISTANCES) for (const [dx, dz] of DOORS) {
    if (!wayIsOpen(tree, ground, dx, dz, TRUNK + distance)) continue;
    return { at: [tree.cx + dx * (TRUNK + distance), tree.base, tree.cz + dz * (TRUNK + distance)], yaw: Math.atan2(dx, dz), pitch: PITCH };
  }
  return null;
}

function wayIsOpen(tree: TreeFoot, ground: GroundProbe, dx: number, dz: number, from: number): boolean {
  for (let along = TRUNK - ROOM; along <= from + ROOM; along++) for (let side = -ROOM; side <= ROOM; side++) {
    const x = tree.cx + dx * along - dz * side, z = tree.cz + dz * along + dx * side;
    if (!ground.firm(x, tree.base - 1, z)) return false;
    for (let up = 0; up < HEAD; up++) if (!ground.open(x, tree.base + up, z)) return false;
  }
  return true;
}

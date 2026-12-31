import { TREE_STORIES } from './tree';
import type { GroundProbe, TreeFoot, TreeWakeView } from './tree-wake';

export const CROWN_STORY = TREE_STORIES.findIndex(s => s.key === 'canopy');

const FLOOR = TREE_STORIES[CROWN_STORY].y0 + 2;
const DISTANCES = [16, 14, 18, 12, 20, 10];
const TURNS = 16;
const AHEAD = 7;
const SIDE = 4;
const ROOM = 2;
const HEAD = 5;
const PITCH = 0.04;

export function crownWakeView(tree: TreeFoot, ground: GroundProbe): TreeWakeView | null {
  for (const distance of DISTANCES) for (let turn = 0; turn < TURNS; turn++) {
    const a = (turn / TURNS) * Math.PI * 2, x = tree.cx + Math.round(Math.cos(a) * distance), z = tree.cz + Math.round(Math.sin(a) * distance);
    const yaw = Math.atan2(x - tree.cx, z - tree.cz);
    if (wayIsOpen(ground, x, tree.base + FLOOR, z, -Math.sin(yaw), -Math.cos(yaw))) return { at: [x + 0.5, tree.base + FLOOR, z + 0.5], yaw, pitch: PITCH };
  }
  return null;
}

function wayIsOpen(ground: GroundProbe, x: number, y: number, z: number, dx: number, dz: number): boolean {
  for (let along = -ROOM; along <= AHEAD; along++) for (let side = -SIDE; side <= SIDE; side++) {
    const cx = Math.floor(x + 0.5 + dx * along - dz * side), cz = Math.floor(z + 0.5 + dz * along + dx * side);
    if (!ground.firm(cx, y - 1, cz)) return false;
    for (let up = 0; up < HEAD; up++) if (!ground.open(cx, y + up, cz)) return false;
  }
  return true;
}

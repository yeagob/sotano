import { LEVELS } from '../content/levels';
import { ROOM_D, ROOM_W } from '../content/rooms';

export const PITCH_X = ROOM_W + 2;
export const PITCH_Z = ROOM_D + 2;
export const MARGIN = 6;
export const GRID = Math.max(...LEVELS.map(l => l.plan.size));
export const ROOTS_GRID = LEVELS[0].plan.size;

export function boxOf(cells: number): { sx: number; sz: number } {
  return { sx: MARGIN * 2 + 2 + cells * PITCH_X, sz: MARGIN * 2 + 2 + cells * PITCH_Z };
}

export const GROUND = boxOf(ROOTS_GRID);

export function originOf(cells: number): number {
  return (GRID - cells) >> 1;
}

/**
 * The voxel world is a square of WORLD_SPAN blocks a side (GEN_VERSION 62, docs/design/built/levels/giant-tree/BRANCHES.md).
 * The eight branches of the tree reach WORLD_REACH blocks from the trunk at any angle, and their balls five more, so the
 * square must hold the tree's centre plus that reach in both axes. The dungeon keeps its own size and sits in the middle of
 * the square: DUNGEON_X and DUNGEON_Z are the shifts that centre it, and MARGIN_X and MARGIN_Z are the dungeon's margins
 * in each axis (what MARGIN was before the square). Every absolute position of the dungeon uses them.
 */
export const WORLD_SPAN = 256;
/** How far a branch's tip is from the trunk's centre (the limb is three times its old length, from the trunk's wall). */
export const WORLD_REACH = 118;
export const DUNGEON_X = (WORLD_SPAN - boxOf(GRID).sx) >> 1;
export const DUNGEON_Z = (WORLD_SPAN - boxOf(GRID).sz) >> 1;
export const MARGIN_X = MARGIN + DUNGEON_X;
export const MARGIN_Z = MARGIN + DUNGEON_Z;

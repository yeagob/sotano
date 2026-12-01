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

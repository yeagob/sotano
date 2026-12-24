// Fixed optional chamber behind the starter hall (#1261). No RNG, plan cells, rewards or encounters.
import { AIR, MAT } from '../content/materials';
import type { RoomInfo } from './floor';
import type { VoxelWorld } from './world';

export const DAILY_READING_DRESSING_ID = 499; // only visual dressing, never a plan room
export const DAILY_READING_H = 5;
export interface DailyReadingRoom {
  readonly id: number;
  readonly x0: number; readonly y0: number; readonly z0: number;
  readonly w: number; readonly d: number; readonly height: number;
  readonly open: Uint8Array;
  readonly entranceX: number;
  readonly entranceZ: number;
}

/** One block west of the spawn axis: leaves the existing chakra wall entirely untouched. */
export function dailyReadingGeometry(start: Pick<RoomInfo, 'hx' | 'hz' | 'y0'>): DailyReadingRoom {
  const w = 11, d = 14;
  return { id: DAILY_READING_DRESSING_ID, x0: start.hx + 1, y0: start.y0, z0: start.hz - 16,
    w, d, height: DAILY_READING_H, open: new Uint8Array(w * d).fill(1),
    entranceX: start.hx + 5, entranceZ: start.hz - 1 };
}

export function readingEntranceMark(dx: number, dy: number): boolean {
  return Math.abs(dx) === Math.abs(dy - 1);
}

/** Change only the allocated blank cells and the 3×3 doorway through the two-block north wall. */
export function carveDailyReadingRoom(w: VoxelWorld, start: RoomInfo): DailyReadingRoom {
  const r = dailyReadingGeometry(start);
  for (let z = r.z0 - 1; z <= r.z0 + r.d; z++) {
    for (let x = r.x0 - 1; x <= r.x0 + r.w; x++) {
      for (let y = r.y0 - 1; y <= r.y0 + r.height; y++) {
        const inside = x >= r.x0 && x < r.x0 + r.w && z >= r.z0 && z < r.z0 + r.d && y >= r.y0 && y < r.y0 + r.height;
        const i = w.idx(x, y, z);
        w.writeBlock(i, inside ? AIR : MAT.loam);
        w.elem[i] = 0;
      }
    }
  }
  for (let layer = 0; layer < 2; layer++) {
    for (let dx = -1; dx <= 1; dx++) for (let dy = 0; dy < 3; dy++) {
      const i = w.idx(r.entranceX + dx, r.y0 + dy, r.entranceZ - layer);
      w.writeBlock(i, layer === 0 && !readingEntranceMark(dx, dy) ? MAT.softloam : MAT.dirt);
      w.elem[i] = 0;
    }
  }
  for (let z = r.z0 - 1; z <= r.entranceZ; z += 1) {
    for (let x = r.x0 - 1; x <= r.x0 + r.w; x += 1) {
      w.markDirty(x, r.y0, z);
      w.markDirty(x, r.y0 + r.height, z);
      w.markElemDirty(x, r.y0, z);
      w.markElemDirty(x, r.y0 + r.height, z);
    }
  }
  return r;
}

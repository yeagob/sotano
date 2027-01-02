import { EL_LAVA, EL_WATER, elemByte, elemKind, elemLevel, isFalling, isSource } from '../content/elements';
import type { VoxelSpace } from './space';

export type LavaCell = readonly [number, number, number];
type Lava = Pick<VoxelSpace, 'inside' | 'idx' | 'elemAt' | 'setElemByte'>;
export interface LavaRoom { readonly x0: number; readonly y0: number; readonly z0: number; readonly w: number; readonly d: number; readonly height: number }

const POOL_DEPTH = 3;
const SIDES: readonly LavaCell[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

export function lavaPools(w: Lava, r: LavaRoom, within: (x: number, z: number) => boolean = () => true): LavaCell[][] {
  const pools: LavaCell[][] = [], seen = new Set<number>();
  const inRoom = (x: number, y: number, z: number) =>
    x >= r.x0 && x < r.x0 + r.w && z >= r.z0 && z < r.z0 + r.d && y >= r.y0 - POOL_DEPTH && y < r.y0 + r.height && within(x + 0.5, z + 0.5);
  const take = (x: number, y: number, z: number, pool: LavaCell[]) => {
    if (!w.inside(x, y, z)) return;
    const b = w.elemAt(x, y, z), i = w.idx(x, y, z);
    if (elemKind(b) !== EL_LAVA || seen.has(i) || (isSource(b) && !inRoom(x, y, z))) return;
    seen.add(i);
    pool.push([x, y, z]);
  };
  for (let z = r.z0; z < r.z0 + r.d; z++) for (let y = r.y0 - POOL_DEPTH; y < r.y0 + r.height; y++) for (let x = r.x0; x < r.x0 + r.w; x++) {
    if (!inRoom(x, y, z)) continue;
    const pool: LavaCell[] = [];
    take(x, y, z, pool);
    for (let i = 0; i < pool.length; i++) for (const [dx, dy, dz] of SIDES) take(pool[i][0] + dx, pool[i][1] + dy, pool[i][2] + dz, pool);
    if (pool.length) pools.push(pool);
  }
  return pools;
}

export function poolToWater(w: Lava, pool: readonly LavaCell[]): LavaCell[] {
  const turned = pool.filter(([x, y, z]) => elemKind(w.elemAt(x, y, z)) === EL_LAVA);
  for (const [x, y, z] of turned) {
    const b = w.elemAt(x, y, z);
    w.setElemByte(x, y, z, elemByte(EL_WATER, elemLevel(b), isFalling(b)));
  }
  return turned;
}

import { AIR, MAT } from '../content/materials';
import type { FloorResult, RoomInfo } from './floor';
import type { VoxelWorld } from './world';

type Hole = NonNullable<FloorResult['hole']>;

/** The crown gives two opposing views a shared ground (CONCEPTS: dialectic).
 * Its root ribs climb out of the side aisles and meet overhead, leaving the court open. */
export function dressCentralTemple(w: VoxelWorld, room: RoomInfo, hole: Hole) {
  const centreX = hole.x + (hole.size >> 1), centreZ = hole.z + (hole.size >> 1);
  const put = (x: number, y: number, z: number, material: number) => {
    const i = w.idx(centreX + x, room.y0 + y, centreZ + z);
    w.writeBlock(i, material);
    w.elemPut(i, 0);
  };
  const radius = hole.size / 2;
  for (let z = -12; z <= 12; z++) for (let x = -21; x <= 21; x++) {
    const distance = Math.hypot(x, z);
    let stone = MAT.flagstone;
    if (Math.abs(x) >= 17 || Math.abs(z) >= 10) stone = MAT.palestone;
    if (Math.abs(x) === 16 || Math.abs(z) === 9) stone = MAT.log;
    if (distance <= radius + 1.65) stone = MAT.palestone;
    if (distance <= radius + 0.8) stone = MAT.oldbark;
    if (distance <= radius) {
      // The S divides two half-discs. Each carries one eye of the other stone.
      const upper = Math.hypot(x, z + radius / 2), lower = Math.hypot(x, z - radius / 2);
      let pale = x >= 0;
      if (upper < radius / 2) pale = true;
      if (lower < radius / 2) pale = false;
      if (upper < 1.08) pale = false;
      if (lower < 1.08) pale = true;
      stone = pale ? MAT.palestone : MAT.obsidian;
    }
    put(x, -1, z, stone);
  }
  // The cut stone behind the seal is visible only after the toll. Thin pale courses make
  // the depth legible from the rim. Natural rock and elements outside the lining stay intact.
  for (let z = -6; z <= 6; z++) for (let x = -6; x <= 6; x++) {
    const radiusAt = Math.hypot(x, z);
    if (radiusAt <= radius || radiusAt > radius + 1) continue;
    for (let y = hole.yBottom + 2; y < hole.yTop; y++) {
      put(x, y - room.y0, z, (hole.yTop - y) % 4 === 0 ? MAT.palestone : MAT.ashlar);
    }
  }
  // Three pairs of side chapels: buttressed trunks rise from individual roots, split into
  // two overhead boughs and end in the vault. The bark never enters the central combat lanes.
  for (const sign of [-1, 1]) for (const z of [-8, 0, 8]) {
    const sections = [18, 19, 19, 18, 17, 15, 13, 11];
    for (let y = 0; y < sections.length; y++) {
      const x = sections[y] * sign;
      const next = sections[Math.min(y + 1, sections.length - 1)] * sign;
      for (let xx = Math.min(x, next); xx <= Math.max(x, next); xx++) {
        put(xx, y, z, MAT.oldbark);
        put(xx, y, z + (sign > 0 ? 1 : -1), MAT.log);
      }
      if (y >= 4) {
        const branch = z + (z > 0 ? -1 : 1) * (y - 3);
        put(x, y, branch, MAT.bough);
        put(x, y, branch + (z > 0 ? 1 : -1), MAT.bough);
      }
    }
    for (let toe = 0; toe <= 3; toe++) {
      put((18 - toe) * sign, 0, z + Math.floor(toe / 2), MAT.oldbark);
      put((19 + Math.floor(toe / 2)) * sign, 0, z - toe, MAT.log);
    }
  }
  // The roof is carved cedar and warm stone. Six branches travel from the aisle piers
  // into a crown above the seal; the centre remains open to the full height of the vault.
  for (let z = -12; z <= 12; z++) for (let x = -21; x <= 21; x++) {
    for (let y = 5; y <= 8; y++) {
      if (w.genGet(centreX + x, room.y0 + y, centreZ + z) === AIR) continue;
      const r = Math.hypot(x, z);
      const rib = Math.abs(Math.abs(z) - Math.abs(x) * 0.43) < 0.9 || Math.abs(z) < 1;
      put(x, y, z, Math.abs(r - 6.7) < 0.7 || rib ? MAT.palebough : MAT.palestone);
      if (r > 5.7 && (rib || Math.abs(r - 6.7) < 0.55)) put(x, y - 1, z, MAT.oldbark);
      break;
    }
  }
  // Four carved oil stands mark the processional aisles outside the combat ring.
  for (const x of [-9, 9]) for (const z of [-7, 7]) {
    put(x, 0, z, MAT.palestone);
    put(x, 1, z, MAT.palebough);
    put(x, 2, z, MAT.oldbark);
    put(x, 3, z, MAT.palestone);
  }
  // Both ends of the long hall carry an ochre dado and a limestone upper gallery.
  for (const side of [-22, 22]) for (let z = -12; z <= 12; z++) for (let y = 0; y <= 7; y++) {
    put(side, y, z, Math.abs(z) % 4 === 0 || y === 1 ? MAT.oldbark : MAT.palestone);
  }
  // Stone pilasters, lintels and warm wood panels frame the altar and the south approach.
  for (const wall of [-1, 1]) for (let x = -21; x <= 21; x++) {
    if (wall === 1 && Math.abs(x) <= 2) continue;
    const pier = Math.abs(x) % 7 <= 1;
    for (let y = 0; y < 5; y++) {
      const material = pier ? (y === 0 || y === 4 ? MAT.starstone : MAT.log)
        : y === 3 ? MAT.oldbark : MAT.palestone;
      put(x, y, wall * 13, material);
    }
  }
  // A fan of pale roots grows in relief from the practice alcove on the far wall.
  for (let x = -8; x <= 8; x++) {
    const spread = Math.abs(x);
    for (const y of [2 + Math.floor(spread / 2), 3 + Math.floor(spread / 3)]) {
      put(x, y, -12, MAT.palebough);
    }
    if (spread <= 1) for (let y = 0; y <= 5; y++) put(x, y, -12, MAT.oldbark);
  }

}

/** Every vertical drop in the central throat meets dry stone; old layouts may have had
 * incidental dressing here. The stair lips at its north and south edges lead inward. */
export function prepareTempleLanding(w: VoxelWorld, start: RoomInfo) {
  const cx = start.hx + 6, cz = start.hz + 3;
  for (let z = -3; z <= 3; z++) for (let x = -5; x <= 5; x++) {
    if (x * x + z * z > 5.5 ** 2) continue;
    for (let y = -1; y < 5; y++) {
      const i = w.idx(cx + x, start.y0 + y, cz + z);
      w.writeBlock(i, y < 0 ? MAT.flagstone : AIR);
      w.elemPut(i, 0);
    }
  }
}

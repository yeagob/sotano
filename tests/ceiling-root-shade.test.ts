// The opening rooms' small ceiling roots (issue #860): seen from below they showed as black specks under the ceiling,
// because they took the dressing's darker bottom shade on the darkest steps of the root bark ramp and the room light kept
// that shade. They now take the blocks' face shade and the room light's baked swap, like the ceiling they hang from.

import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { pal } from '../src/content/palette';
import { FACES } from '../src/world/mesher';
import { Batch, BLOCK_SHADE, DRESSING_SHADE, ceilingRoot } from '../src/render/room-dressing';
import { RoomLight } from '../src/render/room-light';
import type { DressingRoom, DressingWorld } from '../src/render/dressing-plan';

const room: DressingRoom = { id: 1, x0: 0, y0: 0, z0: 0, w: 12, d: 7, height: 4, open: new Uint8Array(12 * 7).fill(1) };
/** Air inside the room, solid everywhere else: the ceiling is the row y = 4. */
const world: DressingWorld = {
  solid: (x, y, z) => !(x >= 0 && x < room.w && z >= 0 && z < room.d && y >= 0 && y < room.height),
  elemAt: () => 0,
};

/** The colour of the bottom face (normal -Y) of each box of a Batch geometry: each box writes six faces of four
 *  vertices, +X, -X, +Y, -Y, +Z, -Z, so the bottom is the fourth face of each box. */
function bottomColours(g: THREE.BufferGeometry): THREE.Color[] {
  const col = g.getAttribute('color') as THREE.BufferAttribute, out: THREE.Color[] = [];
  for (let v = 3 * 4; v < col.count; v += 24) out.push(new THREE.Color().fromBufferAttribute(col, v));
  return out;
}

const sum = (c: THREE.Color) => c.r + c.g + c.b;

describe('ceiling roots of the opening rooms (issue #860)', () => {
  it("the block shade table is the mesher's, face for face", () => {
    expect(BLOCK_SHADE).toEqual(FACES.map(f => f.shade));
  });

  it("every face seen from below is at least as light as root bark under the blocks' bottom shade", () => {
    const root = ceilingRoot(room, world, 2, 1)!;
    expect(root).toBeDefined();
    const least = new THREE.Color(pal('mat.rootbark.base')).multiplyScalar(FACES[3]!.shade);
    const bottoms = bottomColours(root.mesh.geometry);
    expect(bottoms.length).toBe(3);
    for (const c of bottoms) expect(sum(c)).toBeGreaterThanOrEqual(sum(least) - 1e-6);
  });

  it("takes the room light as a baked block face, so its shade is swapped like the ceiling's", () => {
    const light = new RoomLight(1e6);
    const root = ceilingRoot(room, world, 2, 1, light)!;
    expect((root.mesh.material as THREE.Material).customProgramCacheKey()).toMatch(/room-light-2b$/);
  });

  it('the rest of the dressing keeps its own face shade', () => {
    const b = new Batch();
    b.box(0, 0, 0, 1, 1, 1, 'mat.rootbark.base');
    const [bottom] = bottomColours(b.geometry());
    const expected = new THREE.Color(pal('mat.rootbark.base')).multiplyScalar(DRESSING_SHADE[3]!);
    expect(bottom!.r).toBeCloseTo(expected.r, 6);
  });
});

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pal, type PalToken } from '../content/palette';

// A cookfire, not half a still: a squat range with a deep firebox, an open copper stewpot
// and a beechwood ladle resting inside. The broken courses, shadow in the mouth and food
// at the rim read without labels. No added light or animation. One tile and one draw call.
type Ramp = readonly [PalToken, PalToken, PalToken];
const MASONRY: Ramp = ['mat.flagstone.dark', 'mat.flagstone.base', 'mat.flagstone.hi'];
const ROUGH: Ramp = ['mat.flagstone.outline', 'mat.flagstone.dark', 'mat.flagstone.base'];
const IRON: Ramp = ['iron.dark', 'iron.base', 'iron.hi'];
const CHAR: Ramp = ['mat.flagstone.outline', 'el.smoke', 'el.ember.dead'];
const COPPER: Ramp = ['copper.dark', 'copper.base', 'copper.hi'];
const WOOD: Ramp = ['mat.crate.dark', 'mat.crate.base', 'mat.crate.hi'];
const BROTH: Ramp = ['mat.crate.dark', 'mat.crate.base', 'copper.base'];
const HERBS: Ramp = ['mat.leaf.dark', 'mat.leaf.base', 'mat.leaf.hi'];
const TURNIP: Ramp = ['bone.faded', 'bone.dim', 'bone.paper'];

export function buildKitchenModel(): THREE.Group {
  const parts: THREE.BufferGeometry[] = [];
  function box(x: number, y: number, z: number, w: number, h: number, d: number, ramp: Ramp) {
    const geom = new THREE.BoxGeometry(w / 16, h / 16, d / 16).translate((x + w / 2) / 16, (y + h / 2) / 16, (z + d / 2) / 16);
    const normals = geom.getAttribute('normal'), colors = [];
    for (let i = 0; i < normals.count; i++) {
      const shade = normals.getY(i) > 0 ? 2 : normals.getY(i) < 0 || normals.getX(i) > 0 || normals.getZ(i) < 0 ? 0 : 1;
      const color = new THREE.Color(pal(ramp[shade]));
      colors.push(color.r, color.g, color.b);
    }
    geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    parts.push(geom);
  }
  // Firewood stacked behind the open face (+Z); paired ledges leave a real recess.
  box(1, 0, 1, 14, 1, 14, ROUGH);
  for (let y = 1; y < 7; y += 2) {
    box(1, y, 2, 3, 2, 12 - (y === 3 ? 1 : 0), y === 3 ? ROUGH : MASONRY);
    box(12, y, 2, 3, 2, 12 - (y === 5 ? 1 : 0), y === 5 ? ROUGH : MASONRY);
    box(4, y, 2, 8, 2, 3, ROUGH);
  }
  for (const [x, z] of [[5, 6], [8, 7], [10, 5]]) {
    box(x, 1, z, 2, 2, 6, CHAR);
    box(x, 1, z + 6, 2, 2, 1, WOOD);
  }
  box(1, 7, 1, 14, 1, 14, MASONRY);
  box(2, 8, 2, 12, 1, 12, IRON);
  // Stepped, hollow pot: a square at any one texel, a round silhouette from across the room.
  const cx = 8, cz = 8;
  for (const [y, radius, inner] of [[9, 3.5, 0], [10, 5, 3.5], [11, 5.5, 4], [12, 5.5, 4],
      [13, 5.5, 4.2], [14, 6, 4.6]]) {
    // Coalesce each horizontal run of the same paint: a round voxel silhouette without one box per texel.
    for (let z = 2; z < 14; z++) {
      let start = 2, paint: Ramp | undefined;
      for (let x = 2; x <= 14; x++) {
        const r = Math.hypot(x + 0.5 - cx, z + 0.5 - cz);
        const next = x === 14 ? undefined : r <= radius && r >= inner ? (y === 14 ? IRON : COPPER)
          : y === 13 && r < inner ? BROTH : undefined;
        if (next !== paint) {
          if (paint) box(start, y, z, x - start, 1, 1, paint);
          start = x;
          paint = next;
        }
      }
    }
  }
  // Cast ears on the sides, open in the middle; herbs and root pieces break the broth's surface.
  for (const x of [0, 13]) {
    box(x, 12, 6, 3, 1, 1, IRON); box(x, 12, 9, 3, 1, 1, IRON);
    box(x === 0 ? 0 : 15, 12, 7, 1, 1, 2, IRON);
  }
  box(6, 14, 9, 2, 0.4, 1, TURNIP); box(9, 14, 7, 1, 0.4, 2, HERBS);
  box(5, 14, 7, 1, 0.4, 1, HERBS);
  // A stair-stepped wooden spoon rests on the back rim and rises out of the round pot.
  box(6, 14, 5, 3, 1, 2, WOOD);
  for (let i = 0; i < 6; i++) box(6 - Math.floor(i / 2), 15 + i, 5 - Math.floor(i / 2), 1, 1, 1, WOOD);
  const merged = mergeGeometries(parts)!;
  for (const part of parts) part.dispose();
  const body = new THREE.Mesh(merged, new THREE.MeshLambertMaterial({ vertexColors: true }));
  body.name = 'stew-range';
  const root = new THREE.Group();
  root.name = 'kitchen';
  root.add(body);
  return root;
}

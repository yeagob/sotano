import * as THREE from 'three';
import { pal, type PalToken } from '../content/palette';

export interface Voxel {
  readonly x: number; readonly y: number; readonly z: number;
  readonly w: number; readonly h: number; readonly d: number;
  readonly color: PalToken;
}

const FACES: readonly (readonly [readonly [number, number, number], readonly (readonly [number, number, number])[]])[] = [
  [[1, 0, 0], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]]],
  [[-1, 0, 0], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]],
  [[0, 1, 0], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]],
  [[0, -1, 0], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]],
  [[0, 0, 1], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]],
  [[0, 0, -1], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]],
];

export const VOXEL_INDICES = FACES.length * 6;

export function voxelGeometry(voxels: readonly Voxel[]): THREE.BufferGeometry {
  const position: number[] = [], normal: number[] = [], color: number[] = [], index: number[] = [];
  const tint = new THREE.Color();
  for (const v of voxels) {
    tint.setHex(pal(v.color));
    for (const [n, corners] of FACES) {
      const first = position.length / 3;
      for (const c of corners) {
        position.push(v.x + c[0] * v.w / 2, v.y + c[1] * v.h / 2, v.z + c[2] * v.d / 2);
        normal.push(...n);
        color.push(tint.r, tint.g, tint.b);
      }
      index.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geometry.setIndex(index);
  return geometry;
}

export class VoxelShape {
  readonly group = new THREE.Group();

  constructor(matter: readonly Voxel[], light: readonly Voxel[], lit: THREE.Material, glow: THREE.Material) {
    if (matter.length) this.group.add(new THREE.Mesh(voxelGeometry(matter), lit));
    if (light.length) this.group.add(new THREE.Mesh(voxelGeometry(light), glow));
  }

  release() {
    this.group.removeFromParent();
    for (const mesh of this.group.children) (mesh as THREE.Mesh).geometry.dispose();
  }
}

export function primer(material: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
  mesh.visible = false;
  return mesh;
}

export const easeIn = (age: number, length = 0.6) => {
  const k = Math.min(1, Math.max(0, age / length));
  return 1 - (1 - k) ** 3;
};

import * as THREE from 'three';
import { pal } from '../content/palette';
import type { DressingRoom, DressingWorld } from './dressing-plan';
import type { RoomLight } from './room-light';

/** The two stones carry a continuous inlay at the world's sixteen texels per block.
 * Each tile follows its actual supporting block when dug or when the whole seal opens. */
export function templeSeal(room: DressingRoom, world: DressingWorld, light?: RoomLight) {
  const size = 11, resolution = size * 16, radius = size / 2;
  const pixels = new Uint8Array(resolution * resolution * 4);
  const chalk = [pal('bone.paper'), pal('bone.dim')];
  const ink = [pal('ink.panel'), pal('ink.bevel')];
  for (let j = 0; j < resolution; j++) for (let i = 0; i < resolution; i++) {
    const x = (i + 0.5) / 16 - radius, z = (j + 0.5) / 16 - radius;
    const r = Math.hypot(x, z), lobe = 2.45;
    const top = Math.hypot(x, z + lobe), bottom = Math.hypot(x, z - lobe);
    let pale = x >= 0;
    if (top < lobe) pale = true;
    if (bottom < lobe) pale = false;
    if (top < 0.78) pale = false;
    if (bottom < 0.78) pale = true;
    const fleck = ((i * 13 + j * 7) ^ (i >> 2) ^ (j >> 1)) % 17 === 0;
    let color = (pale ? chalk : ink)[Number(fleck)];
    if (r > 4.9) color = r < 5.02 || r > 5.22 ? pal('ink.bevel') : pal('bone.dim');
    const k = (j * resolution + i) * 4;
    pixels[k] = color >>> 16; pixels[k + 1] = color >>> 8; pixels[k + 2] = color;
    pixels[k + 3] = r <= 5.31 ? 255 : 0;
  }
  const texture = new THREE.DataTexture(pixels, resolution, resolution, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter; texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true; texture.needsUpdate = true;
  const material = new THREE.MeshBasicMaterial({map: texture, alphaTest: 0.45, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -1});
  material.addEventListener('dispose', () => texture.dispose());
  light?.attach(material);
  const positions: number[] = [], normals: number[] = [], uvs: number[] = [];
  const cells: {x: number; z: number; solid: boolean}[] = [];
  const x0 = room.x0 + (room.w - size) / 2, z0 = room.z0 + (room.d - size) / 2;
  for (let row = 0; row < size; row++) for (let col = 0; col < size; col++) {
    if (Math.hypot(col + 0.5 - radius, row + 0.5 - radius) > radius) continue;
    const x = x0 + col, z = z0 + row;
    cells.push({x, z, solid: false});
    for (const [dx, dz] of [[0, 0], [0, 1], [1, 1], [1, 0]]) {
      positions.push(x + dx, room.y0 + 1/2048, z + dz);
      normals.push(0, 1, 0); uvs.push((col + dx)/size, (row + dz)/size);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  const indices = new THREE.Uint16BufferAttribute(new Uint16Array(cells.length * 6), 1);
  geometry.setIndex(indices); geometry.setDrawRange(0, 0);
  const refresh = () => {
    let changed = false;
    for (const cell of cells) {
      const solid = world.solid(cell.x, room.y0 - 1, cell.z) &&
        (world.untouched?.(cell.x, room.y0 - 1, cell.z) ?? true);
      if (cell.solid !== solid) { cell.solid = solid; changed = true; }
    }
    if (!changed) return;
    let count = 0;
    for (const [n, cell] of cells.entries()) if (cell.solid) {
      const v = n * 4;
      for (const vertex of [v, v+1, v+2, v, v+2, v+3]) indices.setX(count++, vertex);
    }
    indices.needsUpdate = true; geometry.setDrawRange(0, count);
  };
  refresh();
  return {mesh: new THREE.Mesh(geometry, material), refresh};
}

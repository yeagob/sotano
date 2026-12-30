import * as THREE from 'three';
import { AIR, MAT } from '../content/materials';
import { tileUV } from '../content/tiles';
import { FACES, meshChunk } from '../world/mesher';
import type { VoxelSpace } from '../world/space';

export const CRATE_OPEN_LIFE = 0.85;
const MAX_OPENINGS = 16;

type Face = { x: number; y: number; z: number };
type Vertex = [number, number, number];
type UV = [number, number];

class GeometryParts {
  positions: number[] = [];
  uv: number[] = [];
  colors: number[] = [];
  indices: number[] = [];

  add(vertices: Vertex[], uvs: UV[], colors: Vertex[], indices = [0, 1, 2, 0, 2, 3]) {
    const n = this.positions.length / 3;
    vertices.forEach((v, i) => {
      this.positions.push(v[0] - 0.5, v[1], v[2] - 0.5);
      this.uv.push(...uvs[i]!);
      this.colors.push(...colors[i]!);
    });
    this.indices.push(...indices.map(i => n + i));
  }

  build() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    geo.setIndex(this.indices);
    return geo;
  }
}

export function crateOpeningGeometry(world: VoxelSpace, x: number, y: number, z: number, id: number) {
  const block = new Uint8Array(27), elem = new Uint8Array(27);
  const index = (a: number, b: number, c: number) => a + 1 + 3 * (b + 1 + 3 * (c + 1));
  for (let c = -1; c <= 1; c++) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
    const i = index(a, b, c);
    block[i] = world.get(x + a, y + b, z + c);
    elem[i] = world.elemAt?.(x + a, y + b, z + c) ?? 0;
  }
  block[index(0, 0, 0)] = id;
  for (const { n } of FACES) block[index(...n)] = AIR;
  const mesh = meshChunk(block, 1, elem);
  const body = new GeometryParts(), lid = new GeometryParts();
  const tex = [tileUV(MAT.crate, 0, 0), tileUV(MAT.crate, 1, 0), tileUV(MAT.crate, 1, 1), tileUV(MAT.crate, 0, 1)];
  const dark = Array.from({ length: 4 }, () => [0.35, 0.35, 0.35] as Vertex);
  const reverse = [0, 2, 1, 0, 3, 2];
  const inner = (v: Vertex): Vertex => [0.125 + v[0] * 0.75, v[1] === 0 ? 0.125 : 1, 0.125 + v[2] * 0.75];
  const inset = (v: Vertex, yy: number): Vertex => [0.015 + v[0] * 0.97, yy, 0.015 + v[2] * 0.97];

  for (let f = 0; f < 6; f++) {
    const vertices = Array.from({ length: 4 }, (_, i) => Array.from(mesh.positions.slice((f * 4 + i) * 3, (f * 4 + i + 1) * 3)) as Vertex);
    const uvs = Array.from({ length: 4 }, (_, i) => Array.from(mesh.uvs.slice((f * 4 + i) * 2, (f * 4 + i + 1) * 2)) as UV);
    const colors = Array.from({ length: 4 }, (_, i) => Array.from(mesh.colors.slice((f * 4 + i) * 3, (f * 4 + i + 1) * 3)) as Vertex);
    const indices = Array.from(mesh.indices.slice(f * 6, f * 6 + 6)).map(i => i - f * 4);
    if (f === 2) {
      lid.add(vertices.map(v => inset(v, 1.002)), uvs, colors, indices);
      lid.add(vertices.map(v => inset(v, 0.94)), uvs, dark, reverse);
      const rim = (a: number, b: number, c: number, d: number) => {
        const points: Vertex[] = [[a, 1, 1 - c], [b, 1, 1 - c], [b, 1, 1 - d], [a, 1, 1 - d]];
        const st = [[a, c], [b, c], [b, d], [a, d]].map(([u, v]) => [
          uvs[0]![0] + (uvs[1]![0] - uvs[0]![0]) * u!,
          uvs[0]![1] + (uvs[3]![1] - uvs[0]![1]) * v!,
        ] as UV);
        body.add(points, st, colors);
      };
      rim(0, 1, 0, 0.125);
      rim(0, 1, 0.875, 1);
      rim(0, 0.125, 0.125, 0.875);
      rim(0.875, 1, 0.125, 0.875);
    } else {
      body.add(vertices, uvs, colors, indices);
      body.add(vertices.map(inner), tex, dark, reverse);
      if (f !== 3) lid.add(vertices.map(v => inset(v, v[1] ? 1.002 : 0.94)), uvs, colors, indices);
    }
  }
  return { body: body.build(), lid: lid.build() };
}

interface Opening {
  root: THREE.Group;
  body: THREE.Mesh;
  lid: THREE.Mesh;
  pivot: THREE.Group;
  axis: THREE.Vector3;
  life: number;
  low: boolean;
}

export class CrateOpenings {
  readonly list: Opening[] = [];
  constructor(private scene: THREE.Scene) {}

  open(world: VoxelSpace, x: number, y: number, z: number, id: number, material: THREE.Material, face?: Face) {
    if (this.list.length >= MAX_OPENINGS) this.remove(this.list.shift()!);
    const geo = crateOpeningGeometry(world, x, y, z, id);
    const root = new THREE.Group();
    root.position.set(x + 0.5, y, z + 0.5);
    const body = new THREE.Mesh(geo.body, material), lid = new THREE.Mesh(geo.lid, material);
    const nx = face && (face.x || face.z) ? face.x : 0, nz = face && (face.x || face.z) ? face.z : 1;
    const axis = new THREE.Vector3(-nz, 0, nx).normalize();
    const pivot = new THREE.Group();
    pivot.position.set(-nx * 0.4375, 0.94, -nz * 0.4375);
    lid.position.copy(pivot.position).negate();
    root.add(body, pivot);
    pivot.add(lid);
    this.scene.add(root);
    this.list.push({ root, body, lid, pivot, axis, low: world.solid(x, y + 1, z), life: CRATE_OPEN_LIFE });
    return CRATE_OPEN_LIFE;
  }

  update(dt: number) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const o = this.list[i]!;
      o.life -= dt;
      if (o.life <= 1e-9) { this.remove(o); this.list.splice(i, 1); continue; }
      const t = 1 - o.life / CRATE_OPEN_LIFE;
      const open = Math.min(1, t / 0.48);
      const angle = Math.PI * 0.49 * (1 - (1 - open) ** 3);
      o.pivot.quaternion.setFromAxisAngle(o.axis, angle);
      const settle = Math.max(0, 1 - Math.max(0, t - 0.58) / 0.42);
      const ceilingScale = o.low ? Math.min(1, 1 / (0.94 + 0.97 * Math.sin(angle) + 0.062 * Math.cos(angle))) : 1;
      o.root.scale.setScalar(settle * ceilingScale);
    }
  }

  clear() {
    for (const o of this.list) this.remove(o);
    this.list.length = 0;
  }

  private remove(o: Opening) {
    o.root.removeFromParent();
    o.body.geometry.dispose();
    o.lid.geometry.dispose();
  }
}

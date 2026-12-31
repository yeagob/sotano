// Chunk meshing: visible faces only, per-vertex ambient occlusion and per-face shading.
// A pure function (no three.js, no DOM) so it can run inside a Web Worker.

import { AIR, MODEL_DRAWN } from '../content/materials';
import { tileFor, tileUV } from '../content/tiles';
import { cloud, floorAt, FRAME_BASE, FRAME_RAMP, GROWTH, mix, TRIAL, trialTile, type TrialLook } from '../content/trial-look';

type V3 = [number, number, number];

/** Faces: normal, base corner and u, v axes with u × v = normal (so corners come out counter-clockwise). */
export const FACES: { n: V3; base: V3; u: V3; v: V3; shade: number }[] = [
  { n: [1, 0, 0], base: [1, 0, 1], u: [0, 0, -1], v: [0, 1, 0], shade: 0.8 },
  { n: [-1, 0, 0], base: [0, 0, 0], u: [0, 0, 1], v: [0, 1, 0], shade: 0.8 },
  { n: [0, 1, 0], base: [0, 1, 1], u: [1, 0, 0], v: [0, 0, -1], shade: 1.0 },
  { n: [0, -1, 0], base: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1], shade: 0.5 },
  { n: [0, 0, 1], base: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0], shade: 0.65 },
  { n: [0, 0, -1], base: [1, 0, 0], u: [-1, 0, 0], v: [0, 1, 0], shade: 0.65 },
];

const CORNERS: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
const MOSS = 35;
const AO_CURVE = [0.5, 0.68, 0.84, 1];

export interface MeshData {
  positions: Float32Array;
  uvs: Float32Array;
  colors: Float32Array;
  indices: Uint32Array;
}

/** Warm glow baked on faces lit by lava or fire (until block light lands, art guide §8). */
const GLOW: [number, number, number] = [0.75, 0.32, -0.1];

/** `padded` is a (size+2)³ cube with the chunk in the middle and a 1-voxel border from its neighbours.
 *  `elem`, the same cube of the element layer, bakes a warm glow on faces next to lava or fire. */
export function meshChunk(padded: Uint8Array, size: number, elem?: Uint8Array, look?: TrialLook, origin: readonly number[] = [0, 0, 0]): MeshData {
  const P = size + 2;
  const at = (x: number, y: number, z: number) => padded[(x + 1) + P * ((y + 1) + P * (z + 1))];
  const lit = (x: number, y: number, z: number) => {
    if (!elem || x < -1 || y < -1 || z < -1 || x > size || y > size || z > size) return 0;
    const k = elem[(x + 1) + P * ((y + 1) + P * (z + 1))] >> 6;
    return k === 2 ? 1 : k === 3 ? 0.8 : 0;
  };
  const occ = (x: number, y: number, z: number) => (at(x, y, z) !== AIR ? 1 : 0);

  const pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [];
  const [ox, oy, oz] = origin;
  const wet = (x: number, y: number, z: number) => {
    if (!elem) return false;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
      const a = x + i, b = y + j, c = z + k;
      if (a < -1 || b < -1 || c < -1 || a > size || b > size || c > size) continue;
      if (elem[(a + 1) + P * ((b + 1) + P * (c + 1))] >> 6 === 1) return true;
    }
    return false;
  };
  const varied = (m: number, f: number, x: number, y: number, z: number, F: { n: V3; u: V3; v: V3 }) => {
    const X = ox + x, Y = oy + y, Z = oz + z, k = floorAt(Y);
    if (k < 1 || k > 9 || trialTile(m, 0) < 0) return -1;
    const [fx, fy, fz] = [x + F.n[0], y + F.n[1], z + F.n[2]];
    const g = cloud(X, Y, Z, 3.5, 71), r = mix(X, Y, Z, 200 + f), reach = GROWTH[k] + (wet(fx, fy, fz) ? 0.2 : 0);
    if (F.n[1] === 1) {
      const sides = [F.u, F.v, F.u.map(q => -q), F.v.map(q => -q)];
      const near = m !== MOSS && sides.some(([a, b, c]) => at(x + a, y + b, z + c) === MOSS);
      const edge = sides.some(([a, b, c]) => at(fx + a, fy + b, fz + c) !== AIR);
      if (near ? r < 0.7 : g < reach - 0.12 && (edge ? r < 0.75 : r < 0.3)) return trialTile(m, TRIAL.growth);
    }
    if (F.n[1] === 0) {
      if (at(x, y + 1, z) === AIR && g < reach + 0.05) return trialTile(m, TRIAL.fringe);
      if (at(fx, fy - 1, fz) !== AIR && g < reach + 0.04) return trialTile(m, TRIAL.climb);
      if (at(fx, fy + 1, fz) !== AIR && g < reach - 0.08) return trialTile(m, TRIAL.fringe);
    }
    if (r < 0.1) return trialTile(m, TRIAL.worn);
    return r < 0.45 ? trialTile(m, TRIAL.alt) : -1;
  };

  for (let z = 0; z < size; z++) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const m = at(x, y, z);
    if (m === AIR || MODEL_DRAWN[m]) continue;
    for (let f = 0; f < 6; f++) {
      const F = FACES[f];
      const fx = x + F.n[0], fy = y + F.n[1], fz = z + F.n[2];
      const n = at(fx, fy, fz);
      if (n !== AIR && !MODEL_DRAWN[n]) continue;
      let tile = tileFor(m, f);
      if (look?.tiles) { const t = varied(m, f, x, y, z, F); if (t >= 0) tile = t; }
      if (look?.frames && m === 10 && FRAME_RAMP[floorAt(oy + y)]) tile = FRAME_BASE + floorAt(oy + y);
      const one = look?.tint ? 0.94 + 0.12 * mix(ox + x, oy + y, oz + z, 9) : 1;
      const v0 = pos.length / 3;
      // light from an element in the cell in front of the face, or one step beyond it
      let g = lit(fx, fy, fz);
      if (elem && g < 1) for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]])
        g = Math.max(g, lit(fx + dx, fy + dy, fz + dz) * 0.55);
      const ao: number[] = [];
      for (const [a, b] of CORNERS) {
        const cx = F.base[0] + a * F.u[0] + b * F.v[0];
        const cy = F.base[1] + a * F.u[1] + b * F.v[1];
        const cz = F.base[2] + a * F.u[2] + b * F.v[2];
        pos.push(x + cx, y + cy, z + cz);
        const [tu, tv] = tileUV(tile, a, b);
        uv.push(tu, tv);
        // the vertex's side neighbours, in the layer in front of the face
        const su = a ? 1 : -1, sv = b ? 1 : -1;
        const ux = F.u[0] * su, uy = F.u[1] * su, uz = F.u[2] * su;
        const vx = F.v[0] * sv, vy = F.v[1] * sv, vz = F.v[2] * sv;
        const s1 = occ(fx + ux, fy + uy, fz + uz);
        const s2 = occ(fx + vx, fy + vy, fz + vz);
        const c = occ(fx + ux + vx, fy + uy + vy, fz + uz + vz);
        const level = s1 && s2 ? 0 : 3 - (s1 + s2 + c);
        ao.push(level);
        let l = AO_CURVE[level] * F.shade * one;
        if (look?.tint) l *= 0.74 + 0.5 * cloud(ox + x + cx, oy + y + cy, oz + z + cz, 5, 33);
        col.push(l + g * GLOW[0], l + g * GLOW[1], l + g * GLOW[2]);
      }
      // flip the quad diagonal so the occlusion does not look anisotropic
      if (ao[0] + ao[2] < ao[1] + ao[3]) idx.push(v0 + 1, v0 + 2, v0 + 3, v0 + 1, v0 + 3, v0);
      else idx.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3);
    }
  }
  return {
    positions: new Float32Array(pos),
    uvs: new Float32Array(uv),
    colors: new Float32Array(col),
    indices: new Uint32Array(idx),
  };
}

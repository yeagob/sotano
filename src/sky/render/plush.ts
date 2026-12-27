import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { frostColour } from '../../render/frost-tint';
import type { EnemyDef, ModelPart } from '../../enemies/types';
import { buildModel, type View } from '../../entities/enemies';

export interface PlushPart extends ModelPart {
  bevel?: number;
  cut?: number;
  taper?: readonly [number, number];
  off?: readonly [number, number, number];
  matte?: boolean;
}

const EPS = 1e-4;
const ORIGIN = [0, 0, 0] as const;
const SIGNS = [-1, 1] as const;

export function plushGeometry(p: PlushPart): THREE.BufferGeometry {
  const h = p.size.map(v => v / 2) as [number, number, number];
  const b = Math.min(p.bevel ?? 0, ...h.map(v => v * 0.98));
  const points: number[] = [], ramp: number[] = [];
  const [tx, tz] = p.taper ?? [1, 1];
  const put = (v: readonly number[]) => {
    const u = v[1]! / p.size[1] + 0.5;
    points.push(v[0]! * (1 + (tx - 1) * u), v[1]!, v[2]! * (1 + (tz - 1) * u));
    ramp.push(u);
  };
  const tri = (a: number[], c: number[], d: number[]) => {
    const n = [0, 1, 2].map(i => a[i]! + c[i]! + d[i]!);
    const [u, v] = [c, d].map(q => q.map((x, i) => x - a[i]!));
    const cross = [u![1]! * v![2]! - u![2]! * v![1]!, u![2]! * v![0]! - u![0]! * v![2]!, u![0]! * v![1]! - u![1]! * v![0]!];
    const out = cross[0]! * n[0]! + cross[1]! * n[1]! + cross[2]! * n[2]! > 0;
    for (const q of out ? [a, c, d] : [a, d, c]) put(q);
  };
  const quad = (a: number[], c: number[], d: number[], e: number[]) => { tri(a, c, d); tri(a, d, e); };
  const at = (axis: number, s: number, u: number, v: number, du: number, dv: number) => {
    const q = [0, 0, 0], i = (axis + 1) % 3, j = (axis + 2) % 3;
    q[axis] = s * h[axis]!; q[i] = u * (h[i]! - du); q[j] = v * (h[j]! - dv);
    return q;
  };
  const cut = Math.min(p.cut ?? 0, h[0] * 0.98, h[1] * 0.98);
  if (cut > EPS) {
    const rim: [number, number][] = [[1, -1], [1, 1], [-1, 1], [-1, -1]].flatMap(([x, y], i) => {
      const a: [number, number] = [x! * h[0], y! * (h[1] - cut)], c: [number, number] = [x! * (h[0] - cut), y! * h[1]];
      return i % 2 ? [a, c] : [c, a];
    });
    rim.forEach((a, i) => {
      const c = rim[(i + 1) % rim.length]!;
      quad([...a, -h[2]], [...c, -h[2]], [...c, h[2]], [...a, h[2]]);
      if (i > 0 && i < rim.length - 1) for (const s of SIGNS) tri([...rim[0]!, s * h[2]], [...a, s * h[2]], [...c, s * h[2]]);
    });
  } else for (let axis = 0; axis < 3; axis++) for (const s of SIGNS) {
    quad(at(axis, s, -1, -1, b, b), at(axis, s, 1, -1, b, b), at(axis, s, 1, 1, b, b), at(axis, s, -1, 1, b, b));
  }
  if (b > EPS) {
    for (let axis = 0; axis < 3; axis++) for (const u of SIGNS) for (const v of SIGNS) {
      const i = (axis + 1) % 3, j = (axis + 2) % 3;
      const edge = (s: number, onI: boolean) => {
        const q = [0, 0, 0];
        q[axis] = s * (h[axis]! - b); q[i] = u * (h[i]! - (onI ? 0 : b)); q[j] = v * (h[j]! - (onI ? b : 0));
        return q;
      };
      quad(edge(-1, true), edge(1, true), edge(1, false), edge(-1, false));
    }
    for (const x of SIGNS) for (const y of SIGNS) for (const z of SIGNS) {
      tri([x * h[0], y * (h[1] - b), z * (h[2] - b)], [x * (h[0] - b), y * h[1], z * (h[2] - b)], [x * (h[0] - b), y * (h[1] - b), z * h[2]]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.setAttribute('ramp', new THREE.Float32BufferAttribute(ramp, 1));
  return g;
}

function holds(p: PlushPart, v: THREE.Vector3): boolean {
  const h = p.size.map(n => n / 2), b = Math.min(p.bevel ?? 0, ...h.map(n => n * 0.98));
  const u = v.y / p.size[1] + 0.5;
  if (u < 0 || u > 1) return false;
  const [tx, tz] = p.taper ?? [1, 1];
  const d = [Math.abs(v.x) / (1 + (tx - 1) * u) - h[0]!, Math.abs(v.y) - h[1]!, Math.abs(v.z) / (1 + (tz - 1) * u) - h[2]!];
  if (d.some(n => n > -EPS) || (p.cut && d[0]! + d[1]! > -p.cut - EPS)) return false;
  return d[0]! + d[1]! < -b - EPS && d[0]! + d[2]! < -b - EPS && d[1]! + d[2]! < -b - EPS && d[0]! + d[1]! + d[2]! < -2 * b - EPS;
}

const local = (p: PlushPart) => new THREE.Matrix4()
  .makeRotationFromEuler(new THREE.Euler(...(p.rot ?? [p.tilt ?? 0, 0, 0]))).setPosition(...p.pos);

export interface PlushNode { name: string; host: PlushPart | null; parts: PlushPart[]; geometry: THREE.BufferGeometry | null }

export function plushNodes(list: readonly PlushPart[]): PlushNode[] {
  const nodes = new Map<string, PlushNode>([['', { name: '', host: null, parts: [], geometry: null }]]);
  for (const p of list) if (p.name) nodes.set(p.name, { name: p.name, host: p, parts: [p], geometry: null });
  for (const p of list) if (!p.name) (nodes.get(p.parent ?? '') ?? nodes.get('')!).parts.push(p);
  const v = new THREE.Vector3();
  for (const node of nodes.values()) {
    const solid = node.parts.filter(p => Math.min(...p.size) > 0);
    if (!solid.length) continue;
    const at = solid.map(p => (p === node.host ? new THREE.Matrix4().setPosition(...(p.off ?? ORIGIN)) : local(p)));
    const back = at.map(m => m.clone().invert());
    const pieces = solid.map((p, i) => {
      const g = plushGeometry(p).applyMatrix4(at[i]!);
      const pos = g.getAttribute('position'), ramp = g.getAttribute('ramp');
      const points: number[] = [], shade: number[] = [], tint: number[] = [];
      for (let k = 0; k < pos.count; k += 3) {
        const hidden = solid.some((q, j) => j !== i && [0, 1, 2].every(n => holds(q, v.fromBufferAttribute(pos, k + n).applyMatrix4(back[j]!))));
        if (hidden) continue;
        for (let n = 0; n < 3; n++) {
          points.push(pos.getX(k + n), pos.getY(k + n), pos.getZ(k + n));
          shade.push(p.matte ? -1 : ramp.getX(k + n));
          tint.push(p.color);
        }
      }
      g.dispose();
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
      out.setAttribute('ramp', new THREE.Float32BufferAttribute(shade, 1));
      out.setAttribute('tint', new THREE.Float32BufferAttribute(tint, 1));
      out.computeVertexNormals();
      return out;
    });
    node.geometry = mergeGeometries(pieces);
    pieces.forEach(g => g.dispose());
  }
  return [...nodes.values()];
}

export function buildPlush(list: readonly PlushPart[]): View {
  const group = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const parts = new Map<string, THREE.Object3D[]>();
  const painted: { geometry: THREE.BufferGeometry; shade: Float32Array; tint: THREE.BufferAttribute | THREE.InterleavedBufferAttribute }[] = [];
  const turn = new THREE.Quaternion(), normal = new THREE.Vector3();
  for (const node of plushNodes(list)) {
    const object = node.geometry ? new THREE.Mesh(node.geometry, mat) : new THREE.Object3D();
    if (node.host) {
      object.position.set(...node.host.pos);
      object.rotation.set(...(node.host.rot ?? [node.host.tilt ?? 0, 0, 0]));
      parts.set(node.name, [object]);
    } else if (!node.geometry) continue;
    ((node.host?.parent && parts.get(node.host.parent)?.[0]) || group).add(object);
    if (!node.geometry) continue;
    group.updateMatrixWorld(true);
    object.getWorldQuaternion(turn);
    const n = node.geometry.getAttribute('normal'), ramp = node.geometry.getAttribute('ramp');
    const shade = new Float32Array(n.count);
    for (let i = 0; i < n.count; i++) {
      normal.fromBufferAttribute(n, i).applyQuaternion(turn);
      const key = -0.44 * normal.x + 0.78 * normal.y + 0.43 * normal.z;
      shade[i] = ramp.getX(i) < 0 ? 1 : (1.15 + 0.32 * key) * (0.84 + 0.42 * ramp.getX(i));
    }
    node.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n.count * 3), 3));
    painted.push({ geometry: node.geometry, shade, tint: node.geometry.getAttribute('tint') });
    node.geometry.deleteAttribute('ramp');
    node.geometry.deleteAttribute('tint');
  }
  const color = new THREE.Color();
  const paint = (_allied: boolean, frost: boolean) => {
    for (const { geometry, shade, tint } of painted) {
      const colors = geometry.getAttribute('color') as THREE.BufferAttribute;
      for (let i = 0; i < shade.length; i++) {
        color.setHex(tint.getX(i));
        if (frost) frostColour(color, color);
        const k = frost ? 1 : shade[i]!;
        colors.setXYZ(i, color.r * k, color.g * k, color.b * k);
      }
      colors.needsUpdate = true;
    }
  };
  paint(false, false);
  return { group, parts, mats: [mat], tells: [], tellBase: [], paints: [], allied: false, frost: false, coat: new Set([mat]), halos: [], rigidPaint: paint };
}

export const buildCreature = (list: readonly PlushPart[]): View =>
  list.some(p => p.bevel || p.cut) ? buildPlush(list) : buildModel({ model: [...list] } as unknown as EnemyDef);

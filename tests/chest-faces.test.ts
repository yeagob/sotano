// Chests have no clipping faces (owner, 2026-12-06: "no clipping anywhere in the game"): two parts of a chest never
// show a face in the same plane facing the same way over a shared area, because the depth test cannot choose between
// them and they flicker (z-fighting). The lid bands' backs on the hinge side did; they sit a hair behind the lid now.
// Two parts of one material draw the same colour, so a tie between them shows nothing. The bottom plane is skipped: it lies on the floor and is never seen. A patch counts only where it can be seen: the
// space just outside it is not filled by another part.

import { describe, expect, it } from 'vitest';
import * as THREE from 'three';

// buildChest makes a canvas for its planks; the node test environment has none.
(globalThis as { document?: unknown }).document ??= {
  createElement: () => ({
    width: 0, height: 0,
    getContext: () => new Proxy({}, { get: (_t, p) => (p === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true }),
  }),
};
const { buildChest } = await import('../src/render/chest-model');

const EPS = 1e-6;
const AXES = ['x', 'y', 'z'] as const;

/** Every pair of boxes with a face in one plane, facing the same way, over a shared area. */
function coplanar(boxes: { name: string; b: THREE.Box3; mat: unknown }[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const A = boxes[i]!.b, B = boxes[j]!.b;
    // the same material on both sides draws the same colour: a tie between them shows nothing
    if (boxes[i]!.mat === boxes[j]!.mat) continue;
    for (const a of AXES) for (const side of ['min', 'max'] as const) {
      if (Math.abs(A[side][a] - B[side][a]) > EPS) continue;
      if (a === 'y' && side === 'min' && Math.abs(A.min.y) < EPS) continue;
      const [u, v] = AXES.filter(k => k !== a);
      const du = Math.min(A.max[u!], B.max[u!]) - Math.max(A.min[u!], B.min[u!]);
      const dv = Math.min(A.max[v!], B.max[v!]) - Math.max(A.min[v!], B.min[v!]);
      if (!(du > EPS && dv > EPS)) continue;
      // seen only where the space just outside the shared patch is not filled by another part
      const lo = (k: 'x' | 'y' | 'z') => Math.max(A.min[k], B.min[k]), hi = (k: 'x' | 'y' | 'z') => Math.min(A.max[k], B.max[k]);
      const out1 = side === 'min' ? -1e-4 : 1e-4;
      let seen = false;
      for (let s = 0; s < 5 && !seen; s++) for (let t = 0; t < 5 && !seen; t++) {
        const p = new THREE.Vector3();
        p[a] = A[side][a] + out1;
        p[u!] = lo(u!) + (hi(u!) - lo(u!)) * (s + 0.5) / 5;
        p[v!] = lo(v!) + (hi(v!) - lo(v!)) * (t + 0.5) / 5;
        if (!boxes.some(o => o.b.min.x < p.x && p.x < o.b.max.x && o.b.min.y < p.y && p.y < o.b.max.y && o.b.min.z < p.z && p.z < o.b.max.z)) seen = true;
      }
      if (seen) out.push(`${boxes[i]!.name} and ${boxes[j]!.name}: ${side} ${a} = ${(A[side][a] * 16).toFixed(2)} texels`);
    }
  }
  return out;
}

describe('chest faces', () => {
  for (const keys of [0, 1, 2, 3]) for (const practice of [false, true]) {
    it(`no two parts fight in one plane (keys ${keys}, practice ${practice})`, () => {
      const m = buildChest({ keys, practice });
      m.root.updateMatrixWorld(true);
      const boxes: { name: string; b: THREE.Box3; mat: unknown }[] = [];
      let n = 0;
      m.root.traverseVisible(o => {
        if ((o as THREE.Mesh).isMesh) boxes.push({ name: `part ${n++} (${o.parent === m.lid || o.parent?.parent === m.lid ? 'lid' : 'body'})`, b: new THREE.Box3().setFromObject(o), mat: (o as THREE.Mesh).material });
      });
      expect(boxes.length).toBeGreaterThan(10);
      expect(coplanar(boxes)).toEqual([]);
    });
  }
});

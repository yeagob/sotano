// Lamps have no clipping faces (owner, 2026-12-06: "no clipping anywhere in the game"; the wall fixture behind the flame
// flickered at its top). Two boxes of a fixture never show a face in one plane, facing the same way, in different
// colours, over a shared area that can be seen. The wall plane itself (x = 0, where the fixture meets the wall) is
// skipped: what lies against the wall faces into it.

import { describe, expect, it } from 'vitest';
import type { PalToken } from '../src/content/palette';
import { bracket, rootsMount } from '../src/render/room-dressing';

interface Box { min: [number, number, number]; max: [number, number, number]; tok: PalToken }

function record(build: (b: { box: (...a: [number, number, number, number, number, number, PalToken, boolean?]) => void }) => void): Box[] {
  const boxes: Box[] = [];
  build({ box: (x0, y0, z0, x1, y1, z1, tok) => { boxes.push({ min: [x0, y0, z0], max: [x1, y1, z1], tok }); } });
  return boxes;
}

const EPS = 1e-7;

function fights(boxes: Box[]): string[] {
  const out: string[] = [];
  const inside = (p: number[]) => boxes.some(o => o.min.every((m, k) => m < p[k]!) && o.max.every((m, k) => p[k]! < m));
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const A = boxes[i]!, B = boxes[j]!;
    if (A.tok === B.tok) continue;
    for (let a = 0; a < 3; a++) for (const side of ['min', 'max'] as const) {
      if (Math.abs(A[side][a]! - B[side][a]!) > EPS) continue;
      if (a === 0 && side === 'min' && Math.abs(A.min[0]) < EPS) continue;
      const [u, v] = [0, 1, 2].filter(k => k !== a) as [number, number];
      const lo = (k: number) => Math.max(A.min[k]!, B.min[k]!), hi = (k: number) => Math.min(A.max[k]!, B.max[k]!);
      if (!(hi(u) - lo(u) > EPS && hi(v) - lo(v) > EPS)) continue;
      let seen = false;
      for (let s = 0; s < 5 && !seen; s++) for (let t = 0; t < 5 && !seen; t++) {
        const p = [0, 0, 0];
        p[a] = A[side][a]! + (side === 'min' ? -1e-5 : 1e-5);
        p[u] = lo(u) + (hi(u) - lo(u)) * (s + 0.5) / 5;
        p[v] = lo(v) + (hi(v) - lo(v)) * (t + 0.5) / 5;
        if (!inside(p)) seen = true;
      }
      if (seen) out.push(`${A.tok} and ${B.tok}: ${side} ${'xyz'[a]} = ${(A[side][a]! * 16).toFixed(2)} texels`);
    }
  }
  return out;
}

describe('lamp faces', () => {
  it('the iron wall lamp and its soot: no two colours fight in one plane', () => {
    const boxes = record(bracket);
    expect(boxes.length).toBeGreaterThan(4);
    expect(fights(boxes)).toEqual([]);
  });
  it("the Roots' sconce: no two colours fight in one plane", () => {
    const boxes = record(rootsMount);
    expect(boxes.length).toBeGreaterThan(4);
    expect(fights(boxes)).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildPlush, type PlushPart } from '../src/sky/render/plush';
import type { DeityShow, Parts, SkyActor } from '../src/sky/types';
import { DEITIES_AFTER, DEITIES_BEFORE, DEITY_MOVES, DEITY_STATES, type Shot } from '../tools/creature-viewer/deities-entries';

const TRIANGLES = 1400, DRAWS = 14, NEAR = 0.003;

function stage(id: string) {
  const entry = DEITIES_AFTER[id]!, view = buildPlush(entry.list as PlushPart[]);
  const holder = new THREE.Group();
  holder.add(view.group);
  const parts = new Map<string, THREE.Object3D>();
  for (const [name, list] of view.parts) if (list[0]) parts.set(name, list[0]);
  parts.set('@holder', holder);
  let clock = 0;
  const pose = (o: Shot) => {
    clock += 43;
    const t = clock + (o.t ?? 1);
    entry.pose(parts as Parts, { ...o, t }, {
      actor: { state: o.state ?? 'Watching', body: { x: 0, y: 0, z: 0 } } as unknown as SkyActor, telegraphing: null, time: t,
      warning: o.warning ?? null, warn: o.warn ?? 0, strike: o.strike ?? 0, smile: o.smile ?? 0, block: o.block ?? 0,
      blockFrom: { x: o.fromX ?? 0.8, y: 0.2, z: 0.6 }, yaw: 0,
    } as DeityShow);
    holder.updateMatrixWorld(true);
  };
  return { holder, parts, pose };
}

function visible(root: THREE.Object3D): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  root.traverseVisible(o => { if ((o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh); });
  return out;
}

interface Tri { p: THREE.Vector3[]; n: THREE.Vector3; d: number; c: string; part: string }
function triangles(root: THREE.Object3D): Tri[] {
  const out: Tri[] = [];
  for (const mesh of visible(root)) {
    const pos = mesh.geometry.getAttribute('position'), col = mesh.geometry.getAttribute('color');
    for (let i = 0; i < pos.count; i += 3) {
      const p = [0, 1, 2].map(k => new THREE.Vector3().fromBufferAttribute(pos, i + k).applyMatrix4(mesh.matrixWorld));
      const n = p[1]!.clone().sub(p[0]!).cross(p[2]!.clone().sub(p[0]!));
      if (n.length() < 1e-6) continue;
      n.normalize();
      out.push({ p, n, d: n.dot(p[0]!), c: [0, 1, 2].map(k => col.getComponent(i, k).toFixed(3)).join(), part: mesh.uuid });
    }
  }
  return out;
}

function overlap(a: Tri, b: Tri): number {
  const u = a.p[1]!.clone().sub(a.p[0]!).normalize(), v = a.n.clone().cross(u);
  const flat = (t: Tri) => t.p.map(q => [q.dot(u), q.dot(v)] as [number, number]);
  const clip = flat(b);
  let poly = flat(a);
  for (let i = 0; i < 3 && poly.length; i++) {
    const s = clip[i]!, e = clip[(i + 1) % 3]!, side = (q: [number, number]) => (e[0] - s[0]) * (q[1] - s[1]) - (e[1] - s[1]) * (q[0] - s[0]);
    const next: [number, number][] = [];
    poly.forEach((q, k) => {
      const w = poly[(k + 1) % poly.length]!, g = side(q), h = side(w);
      if (g >= 0) next.push(q);
      if (g * h < 0) { const f = g / (g - h); next.push([q[0] + (w[0] - q[0]) * f, q[1] + (w[1] - q[1]) * f]); }
    });
    poly = next;
  }
  return Math.abs(poly.reduce((sum, q, i) => { const w = poly[(i + 1) % poly.length]!; return sum + q[0] * w[1] - w[0] * q[1]; }, 0)) / 2;
}

function fights(root: THREE.Object3D): string[] {
  const all = triangles(root).sort((a, b) => a.d - b.d), out: string[] = [];
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length && all[j]!.d - all[i]!.d < NEAR; j++) {
    const a = all[i]!, b = all[j]!;
    if (a.c === b.c && a.part === b.part) continue;
    if (a.n.dot(b.n) > 0.9998 && overlap(a, b) > 2e-4) out.push(`${a.c} | ${b.c} n ${a.n.toArray().map(v => v.toFixed(2))} at ${a.p[0]!.toArray().map(v => (v * 16).toFixed(1))}`);
  }
  return out;
}

const extremes = (id: string): [string, Shot][] => [
  ['rest', {}], ['close', { ratio: 1 }], ['blink', { t: 4.2 }], ['smile', { smile: 1 }], ['block', { block: 1 }],
  ...DEITY_STATES[id]!.map(state => ['state ' + state, { state }] as [string, Shot]),
  ...DEITY_MOVES[id]!.flatMap(warning => [
    ['warn ' + warning, { warning, warn: 1 }], ['half ' + warning, { warning, warn: 0.2 }], ['strike ' + warning, { warning, warn: 1, strike: 0.6 }],
    ['smile ' + warning, { warning, warn: 1, smile: 1 }],
  ] as [string, Shot][]),
];

describe.each(Object.keys(DEITIES_AFTER))('%s, the redesigned deity', id => {
  it('stays inside its budget in every pose', () => {
    const s = stage(id);
    for (const [label, o] of extremes(id)) {
      s.pose(o);
      const meshes = visible(s.holder);
      expect(meshes.length, label).toBeLessThanOrEqual(DRAWS);
      expect(meshes.reduce((n, m) => n + m.geometry.getAttribute('position').count / 3, 0), label).toBeLessThanOrEqual(TRIANGLES);
    }
  });

  it('has no two faces in one plane in any pose', () => {
    const s = stage(id), found: string[] = [];
    for (const [label, o] of extremes(id)) { s.pose(o); found.push(...fights(s.holder).slice(0, 3).map(f => label + ': ' + f)); }
    expect(found).toEqual([]);
  });

  it('keeps every number finite and stays near its body', () => {
    const s = stage(id);
    for (const [label, o] of extremes(id)) {
      s.pose(o);
      const box = new THREE.Box3();
      for (const t of triangles(s.holder)) for (const q of t.p) box.expandByPoint(q);
      for (const v of [...box.min.toArray(), ...box.max.toArray()]) { expect(Number.isFinite(v), label).toBe(true); expect(Math.abs(v), label).toBeLessThan(5.5); }
    }
  });

  it('warns of every attack with its own pose', () => {
    const s = stage(id), seen = new Map<string, number[]>();
    for (const warning of [null, ...DEITY_MOVES[id]!]) {
      s.pose({ warning, warn: 1 });
      const flat = [...s.parts].flatMap(([, o]) => [...o.matrixWorld.elements.map(v => (o.visible ? v : 0))]);
      for (const [other, was] of seen) expect(Math.hypot(...flat.map((v, i) => v - was[i]!)), `${warning} and ${other}`).toBeGreaterThan(0.4);
      seen.set(String(warning), flat);
    }
  });

  it('shows the smile and hides the open eyes, even in the middle of a warning', () => {
    const s = stage(id);
    s.pose({});
    expect([s.parts.get('eyes')!.visible, s.parts.get('joy')!.visible]).toEqual([true, false]);
    for (const warning of [null, ...DEITY_MOVES[id]!]) {
      s.pose({ smile: 1, warning, warn: warning ? 1 : 0 });
      expect([s.parts.get('eyes')!.visible, s.parts.get('joy')!.visible], String(warning)).toEqual([false, true]);
    }
  });

  it('keeps the part names the frozen model had, or lists the ones it replaced', () => {
    const names = (list: readonly { name?: string }[]) => new Set(list.map(p => p.name).filter(Boolean));
    const now = names(DEITIES_AFTER[id]!.list);
    expect([...names(DEITIES_BEFORE[id]!.list)].filter(n => !now.has(n)).sort()).toMatchSnapshot();
  });
});

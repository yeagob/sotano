import * as THREE from 'three';
import { pal, type PalToken } from '../content/palette';
import type { AmbienceProp, PropKind } from '../content/floors/types';
import { ambienceOf } from '../content/floors';
import { elemKind, EL_NONE } from '../content/elements';
import { unit, type DressingRoom, type DressingWorld, type LampPlace } from './dressing-plan';

export interface PropPlace {
  readonly kind: PropKind;
  readonly x: number; readonly y: number; readonly z: number;
  readonly drop: number;
  readonly tones: readonly [PalToken, PalToken, PalToken];
  readonly support: readonly [number, number, number];
}

export const MAX_PROPS = 14;
export const PROP_HEADROOM = 3;
const LAMP_CLEAR = 1.5;
const DOOR_CLEAR = 2;
const HANGS: Record<PropKind, boolean> = { icicle: true, stalactite: true, root: true, chain: true, crystal: false, fern: false };
const REACH: Record<PropKind, number> = { icicle: 1.4, stalactite: 1.6, root: 1.8, chain: 2.4, crystal: 0.7, fern: 0.45 };
const TONES: Record<PropKind, readonly [PalToken, PalToken, PalToken]> = {
  icicle: ['el.water.body', 'el.water.surface', 'el.water.foam'],
  stalactite: ['mat.deepstone.dark', 'mat.deepstone.base', 'mat.deepstone.hi'],
  root: ['mat.root.dark', 'mat.root.base', 'mat.root.hi'],
  chain: ['iron.dark', 'iron.dark', 'iron.base'],
  crystal: ['ore.tin.dark', 'ore.tin.base', 'ore.tin.hi'],
  fern: ['mat.cavemoss.dark', 'mat.cavemoss.base', 'mat.cavemoss.hi'],
};

export type PropRoom = DressingRoom & { readonly floor?: number; readonly ambience?: string };

export function planProps(room: PropRoom, w: DressingWorld, lamps: readonly LampPlace[] = []): PropPlace[] {
  const props = room.floor === undefined ? undefined : ambienceOf(room.floor, room.ambience)?.props;
  if (!props?.length) return [];
  const out: { at: PropPlace; order: number }[] = [];
  const { id, x0, y0, z0, w: W, d: D, height } = room;
  const isOpen = (c: number, r: number) => c >= 0 && r >= 0 && c < W && r < D && room.open[c + r * W] === 1;
  for (let r = 0; r < D; r++) for (let c = 0; c < W; c++) {
    if (!isOpen(c, r)) continue;
    const x = x0 + c, z = z0 + r;
    if (lamps.some(l => Math.hypot(l.x - x, l.z - z) < LAMP_CLEAR)) continue;
    props.forEach((prop, n) => {
      if (unit(id, x, z, n, 11) >= prop.share) return;
      const at = HANGS[prop.kind] ? hang(prop, x, z, y0, height, w, unit(id, x, z, n, 12)) : grow(prop, c, r, x, z, y0, w, isOpen);
      if (at) out.push({ at, order: unit(id, x, z, n, 13) });
    });
  }
  return out.sort((a, b) => a.order - b.order).slice(0, MAX_PROPS).map(p => p.at);
}

function hang(prop: AmbienceProp, x: number, z: number, y0: number, height: number, w: DressingWorld, roll: number): PropPlace | null {
  let top = y0 + height - 1;
  while (top > y0 && w.solid(x, top, z)) top--;
  let floor = top;
  while (floor > y0 - 3 && !w.solid(x, floor - 1, z)) floor--;
  const free = top + 1 - floor - PROP_HEADROOM;
  if (free < 0.5 || !w.solid(x, top + 1, z)) return null;
  const drop = Math.min(free, REACH[prop.kind] * (0.45 + 0.55 * roll));
  return { kind: prop.kind, x: x + 0.5, y: top + 1, z: z + 0.5, drop, tones: prop.tones ?? TONES[prop.kind], support: [x, top + 1, z] };
}

function grow(prop: AmbienceProp, c: number, r: number, x: number, z: number, y0: number, w: DressingWorld, isOpen: (c: number, r: number) => boolean): PropPlace | null {
  if (w.solid(x, y0, z) || !w.solid(x, y0 - 1, z) || elemKind(w.elemAt(x, y0, z)) !== EL_NONE) return null;
  const walls = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dc, dr]) => !isOpen(c + dc, r + dr) && w.solid(x + dc, y0, z + dr));
  if (!walls.length) return null;
  for (const [dc, dr] of walls) for (let n = -DOOR_CLEAR; n <= DOOR_CLEAR; n++) if (!w.solid(x + dc + n * Math.abs(dr), y0, z + dr + n * Math.abs(dc))) return null;
  const [dc, dr] = walls[0];
  return { kind: prop.kind, x: x + 0.5 + dc * 0.25, y: y0, z: z + 0.5 + dr * 0.25, drop: REACH[prop.kind], tones: prop.tones ?? TONES[prop.kind], support: [x, y0 - 1, z] };
}

class Facets {
  readonly pos: number[] = [];
  readonly col: number[] = [];

  shard(x: number, y: number, z: number, radius: number, length: number, leanX: number, leanZ: number, tones: readonly [PalToken, PalToken, PalToken]) {
    const shoulder = y + length * 0.35;
    const ring = (h: number, k: number) => [0, 1, 2, 3].map(i => {
      const a = i * Math.PI / 2 + 0.6;
      return [x + leanX * k + Math.cos(a) * radius, h, z + leanZ * k + Math.sin(a) * radius];
    });
    const foot = ring(y, 0).map(([px, py, pz]) => [x + (px - x) * 0.7, py, z + (pz - z) * 0.7]);
    const waist = ring(shoulder, 0.35), tip = [x + leanX, y + length, z + leanZ];
    const shade = [tones[1], tones[0], tones[1], tones[2]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      this.tri(foot[i], foot[j], waist[j], shade[i]);
      this.tri(foot[i], waist[j], waist[i], shade[i]);
      this.tri(waist[i], waist[j], tip, shade[(i + 1) % 4]);
    }
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, tone: PalToken, side: PalToken) {
    const [a, b, c, e, f, g] = [x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2];
    const quad = (p: number[][], t: PalToken) => { this.tri(p[0], p[1], p[2], t); this.tri(p[0], p[2], p[3], t); };
    quad([[a, c, g], [b, c, g], [b, e, g], [a, e, g]], tone);
    quad([[b, c, f], [a, c, f], [a, e, f], [b, e, f]], tone);
    quad([[b, c, g], [b, c, f], [b, e, f], [b, e, g]], side);
    quad([[a, c, f], [a, c, g], [a, e, g], [a, e, f]], side);
  }

  private tri(a: number[], b: number[], c: number[], tone: PalToken) {
    const k = new THREE.Color(pal(tone));
    for (const p of [a, b, c]) { this.pos.push(p[0], p[1], p[2]); this.col.push(k.r, k.g, k.b); }
  }
}

function build(f: Facets, p: PropPlace) {
  const r = (n: number) => unit(Math.floor(p.x * 4), Math.floor(p.z * 4), n);
  if (p.kind === 'icicle' || p.kind === 'stalactite') {
    const wide = p.kind === 'icicle' ? 0.11 : 0.2;
    f.shard(p.x, p.y, p.z, wide, -p.drop, 0, 0, p.tones);
    for (let i = 0; i < 2; i++) f.shard(p.x + (r(i) - 0.5) * 0.6, p.y, p.z + (r(i + 4) - 0.5) * 0.6, wide * 0.7, -p.drop * (0.35 + 0.3 * r(i + 8)), 0, 0, p.tones);
    return;
  }
  if (p.kind === 'crystal') {
    f.shard(p.x, p.y, p.z, 0.14, p.drop, (r(1) - 0.5) * 0.2, (r(2) - 0.5) * 0.2, p.tones);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + r(3) * 2;
      f.shard(p.x + Math.cos(a) * 0.16, p.y, p.z + Math.sin(a) * 0.16, 0.08, p.drop * (0.4 + 0.3 * r(i + 5)), Math.cos(a) * 0.14, Math.sin(a) * 0.14, p.tones);
    }
    return;
  }
  if (p.kind === 'fern') {
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + r(1);
      f.shard(p.x, p.y, p.z, 0.05, p.drop * (0.7 + 0.3 * r(i + 2)), Math.cos(a) * 0.26, Math.sin(a) * 0.26, p.tones);
    }
    return;
  }
  if (p.kind === 'chain') {
    for (let y = 0, i = 0; y + 0.2 <= p.drop; y += 0.2, i++) f.box(p.x, p.y - y - 0.2, p.z, i % 2 ? 0.04 : 0.12, 0.18, i % 2 ? 0.12 : 0.04, p.tones[2], p.tones[0]);
    return;
  }
  let x = p.x, z = p.z;
  for (let y = 0, i = 0; y + 0.3 <= p.drop; y += 0.3, i++) {
    const thick = 0.18 * (1 - y / (p.drop + 0.3)) + 0.04;
    f.box(x, p.y - y - 0.3, z, thick, 0.32, thick, p.tones[i % 2 ? 1 : 2], p.tones[0]);
    x += (r(i) - 0.5) * 0.14; z += (r(i + 20) - 0.5) * 0.14;
  }
}

const FALL_CHECK = 0.2;

export class AmbienceProps {
  readonly mesh: THREE.Mesh;
  private readonly parts: { support: readonly [number, number, number]; from: number; to: number }[] = [];
  private wait = 0;

  constructor(places: readonly PropPlace[], private readonly world: DressingWorld, material: THREE.Material) {
    const facets = new Facets();
    for (const p of places) {
      const from = facets.pos.length / 3;
      build(facets, p);
      this.parts.push({ support: p.support, from, to: facets.pos.length / 3 });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(facets.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(facets.col, 3));
    g.computeVertexNormals();
    this.mesh = new THREE.Mesh(g, material);
  }

  update(dt: number) {
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = FALL_CHECK;
    const pos = this.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const { support: [x, y, z], from, to } = this.parts[i];
      if (this.world.solid(x, y, z)) continue;
      for (let v = from; v < to; v++) pos.setXYZ(v, x, y, z);
      pos.needsUpdate = true;
      this.parts.splice(i, 1);
    }
  }
}

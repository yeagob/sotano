import * as THREE from 'three';
import { CHAKRA_LOOK, CHAKRA_THRESHOLD, CHAKRAS, type ChakraId } from '../content/chakras';
import { FLOATING, HANGING, KEEPSAKE_INK, KEEPSAKE_LIT, KEEPSAKE_ROOM, type KeepsakeView, type ProgressLook } from '../content/keepsakes';
import type { PalToken } from '../content/palette';
import { easeIn, primer, VOXEL_INDICES, VoxelShape, voxelGeometry, type Voxel } from './voxel-shape';

const DEPTH = 1.1;
const HALF_H = DEPTH * Math.tan(Math.PI / 6);
const CELL = 0.0098;
const ROOT_CELL = 0.011;
const ROOT_LENGTH = 30;

export const HANG_AT = [-0.43, 0.35, -0.27] as const;
const HANG_DROP = [0.08, 0.06, 0.04] as const;
export const FLOAT_AT = [[-0.87, 0.1], [0.88, -0.16], [-0.84, -0.38]] as const;

interface RootPlace { readonly edge: 'left' | 'right' | 'top' | 'bottom'; readonly at: number; readonly dir: 1 | -1 }
export const ROOT_AT: Readonly<Record<ChakraId, RootPlace>> = {
  root: { edge: 'left', at: -1, dir: 1 },
  sacral: { edge: 'bottom', at: -1, dir: 1 },
  solar: { edge: 'right', at: -0.95, dir: 1 },
  heart: { edge: 'left', at: 0.55, dir: -1 },
  throat: { edge: 'right', at: 0.06, dir: -1 },
  brow: { edge: 'top', at: -0.06, dir: -1 },
  crown: { edge: 'top', at: 0.02, dir: 1 },
};

function spriteShape(rows: readonly string[], chakra: ChakraId | null, lit: THREE.Material, glow: THREE.Material): VoxelShape {
  const tone = CHAKRA_LOOK[chakra ?? 'crown'];
  const ink: Record<string, PalToken> = { ...KEEPSAKE_INK, a: tone.base, g: tone.glow, d: tone.dark, '*': tone.glow };
  const matter: Voxel[] = [], light: Voxel[] = [];
  rows.forEach((row, r) => [...row].forEach((ch, c) => {
    if (ch === '.') return;
    const shines = KEEPSAKE_LIT.has(ch);
    (shines ? light : matter).push({
      x: (c - (row.length - 1) / 2) * CELL, y: -r * CELL, z: 0,
      w: CELL, h: CELL, d: CELL * (shines ? 2.2 : 1.8), color: ink[ch]!,
    });
  }));
  return new VoxelShape(matter, light, lit, glow);
}

interface Strand { readonly cells: Voxel[]; readonly tip: readonly [number, number] }

export function rootStrand(c: ChakraId): Strand {
  const place = ROOT_AT[c];
  const along = place.edge === 'left' || place.edge === 'right';
  const inward = place.edge === 'left' || place.edge === 'bottom' ? 1 : -1;
  let state = CHAKRAS.indexOf(c) * 7919 + 17;
  const roll = (n: number) => { state = (state * 1103515245 + 12345) % 2147483648; return Math.floor(state / 65536) % n; };
  const spot = (u: number, v: number): [number, number] => {
    const a = u * place.dir * ROOT_CELL, b = (v + 0.5) * inward * ROOT_CELL;
    return along ? [b, a] : [a, b];
  };
  const cells: Voxel[] = [];
  const cell = (u: number, v: number, color: PalToken) => {
    const [x, y] = spot(u, v);
    cells.push({ x, y, z: roll(2) * ROOT_CELL * 0.5, w: ROOT_CELL, h: ROOT_CELL, d: ROOT_CELL * 1.4, color });
  };
  let v = 0;
  for (let u = 0; u < ROOT_LENGTH; u++) {
    const end = u > ROOT_LENGTH - 6;
    if (end ? u % 2 === 0 : u % 3 === 2) v = end ? v + 1 : Math.max(0, Math.min(2, v + roll(3) - 1));
    cell(u, v, u % 4 === 1 ? 'mat.bough.base' : 'mat.rootbark.hi');
    if (u < ROOT_LENGTH * 0.55) cell(u, v + 1, 'mat.rootbark.base');
    if (u < ROOT_LENGTH * 0.25) cell(u, v + 2, 'mat.rootbark.base');
    if (u === 9 || u === 17) {
      for (let t = 1; t <= 3; t++) cell(u + t, v + 1 + t, 'mat.rootbark.hi');
      cell(u + 4, v + 5, CHAKRA_LOOK[c].dark);
      cell(u + 5, v + 5, CHAKRA_LOOK[c].base);
    }
  }
  return { cells, tip: spot(ROOT_LENGTH, v + 1) };
}

interface Root {
  readonly chakra: ChakraId;
  readonly strand: THREE.Mesh;
  readonly bud: THREE.Mesh;
  readonly cells: number;
  grown: number;
  target: number;
  open: number;
}

interface Hung { readonly key: string; readonly shape: VoxelShape; age: number }

export class AroundView {
  readonly group = new THREE.Group();
  private readonly lit = new THREE.MeshLambertMaterial({ vertexColors: true });
  private readonly glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  private readonly hung: (Hung | null)[] = Array.from({ length: KEEPSAKE_ROOM }, () => null);
  private readonly afloat: (Hung | null)[] = Array.from({ length: KEEPSAKE_ROOM }, () => null);
  private readonly roots: Root[] = [];
  private yaw: number | null = null;
  private turn = 0;
  private swing = 0;
  private swingSpeed = 0;
  private time = 0;

  constructor() { this.group.add(primer(this.lit)); }

  show(look: ProgressLook) {
    this.place(this.hung, look.keepsakes.filter(k => k.keepsake.place === 'hang'), (k, i) => this.hangShape(k, i));
    this.place(this.afloat, look.keepsakes.filter(k => k.keepsake.place === 'float'), k => this.floatShape(k));
    for (const c of CHAKRAS) {
      const n = Math.min(CHAKRA_THRESHOLD, look.grown[c]);
      let root = this.roots.find(r => r.chakra === c);
      if (!root && n < 2) continue;
      root ??= this.plant(c);
      root.target = n < 2 ? 0 : n / CHAKRA_THRESHOLD;
    }
  }

  private place(slots: (Hung | null)[], views: readonly KeepsakeView[], build: (k: KeepsakeView, slot: number) => VoxelShape) {
    const keyOf = (k: KeepsakeView) => `${k.id}:${k.keepsake.form}`;
    const wanted = new Set(views.map(keyOf));
    slots.forEach((s, i) => { if (s && !wanted.has(s.key)) { s.shape.release(); slots[i] = null; } });
    for (const view of views) {
      const key = keyOf(view);
      if (slots.some(s => s?.key === key)) continue;
      const free = slots.indexOf(null);
      if (free < 0) return;
      const shape = build(view, free);
      this.group.add(shape.group);
      slots[free] = { key, shape, age: 0 };
    }
  }

  private hangShape(k: KeepsakeView, slot: number): VoxelShape {
    const drop = HANG_DROP[slot]!;
    const shape = spriteShape(HANGING[k.keepsake.form as keyof typeof HANGING], k.chakra, this.lit, this.glow);
    for (const mesh of shape.group.children) mesh.position.y = -drop;
    shape.group.add(new THREE.Mesh(voxelGeometry([{ x: 0, y: -drop / 2 + CELL, z: 0, w: 0.004, h: drop + CELL, d: 0.004, color: 'bone.faded' }]), this.lit));
    return shape;
  }

  private floatShape(k: KeepsakeView): VoxelShape {
    const rows = FLOATING[k.keepsake.form as keyof typeof FLOATING];
    const shape = spriteShape(rows, k.chakra, this.lit, this.glow);
    for (const mesh of shape.group.children) mesh.position.y = (rows.length - 1) * CELL / 2;
    return shape;
  }

  private plant(chakra: ChakraId): Root {
    const { cells, tip } = rootStrand(chakra);
    const strand = new THREE.Mesh(voxelGeometry(cells), this.lit);
    const s = ROOT_CELL, look = CHAKRA_LOOK[chakra];
    const bud = new THREE.Mesh(voxelGeometry([
      { x: 0, y: 0, z: 0, w: s * 3, h: s, d: s, color: look.base },
      { x: 0, y: 0, z: 0, w: s, h: s * 3, d: s, color: look.base },
      { x: 0, y: 0, z: s * 0.4, w: s, h: s, d: s, color: look.glow },
    ]), this.glow);
    bud.position.set(tip[0], tip[1], s);
    bud.visible = false;
    strand.add(bud);
    this.group.add(strand);
    const root: Root = { chakra, strand, bud, cells: cells.length, grown: 0, target: 0, open: 0 };
    this.roots.push(root);
    return root;
  }

  update(dt: number, yaw: number, aspect: number, still: boolean, decor: number) {
    const halfW = HALF_H * aspect;
    this.group.visible = decor < 3;
    if (!this.group.visible) return;
    const from = this.yaw ?? yaw;
    this.yaw = yaw;
    const delta = Math.atan2(Math.sin(yaw - from), Math.cos(yaw - from));
    const speed = still || dt <= 0 ? 0 : Math.max(-4, Math.min(4, delta / dt));
    const step = Math.min(dt, 0.05);
    this.turn += (speed - this.turn) * Math.min(1, step * 5);
    this.swingSpeed += (-26 * this.swing - 3.2 * this.swingSpeed + speed * 2.2) * step;
    this.swing = still ? 0 : Math.max(-0.45, Math.min(0.45, this.swing + this.swingSpeed * step));
    if (!still) this.time += dt;

    this.hung.forEach((h, i) => {
      if (!h) return;
      h.age += dt;
      const g = h.shape.group, k = still ? 1 : easeIn(h.age, 0.9);
      g.position.set(HANG_AT[i]! * halfW, HALF_H + (1 - k) * 0.25, -DEPTH);
      g.rotation.set(0, Math.sin(this.time * 0.5 + i * 2) * 0.25, this.swing * (1 - i * 0.12) + Math.sin(this.time * 0.8 + i * 1.7) * 0.03);
    });
    this.afloat.forEach((h, i) => {
      if (!h) return;
      h.age += dt;
      const g = h.shape.group, [x, y] = FLOAT_AT[i]!;
      g.visible = decor < 2;
      g.position.set(
        x * halfW + this.turn * 0.012 + Math.sin(this.time * 0.37 + i * 2.1) * 0.012,
        y * HALF_H + Math.sin(this.time * 0.6 + i * 1.3) * 0.018, -DEPTH);
      g.rotation.set(0, Math.sin(this.time * 0.45 + i) * 0.28, Math.sin(this.time * 0.3 + i * 2.7) * 0.12);
      g.scale.setScalar(Math.max(0.001, still ? 1 : easeIn(h.age)));
    });
    for (const r of this.roots) {
      const p = ROOT_AT[r.chakra], side = p.edge === 'left' || p.edge === 'right';
      r.grown = still ? r.target : r.grown + Math.max(-dt, Math.min(dt * 0.35, r.target - r.grown));
      r.open = Math.max(0, Math.min(1, r.open + (r.grown > 0.999 ? dt : -dt) * 1.5));
      r.strand.visible = r.grown > 0.001;
      r.strand.geometry.setDrawRange(0, Math.ceil(r.grown * r.cells) * VOXEL_INDICES);
      r.strand.position.set(
        side ? (p.edge === 'left' ? -halfW : halfW) : p.at * halfW,
        side ? p.at * HALF_H : (p.edge === 'bottom' ? -HALF_H : HALF_H), -DEPTH);
      r.bud.visible = r.open > 0;
      r.bud.scale.setScalar(Math.max(0.001, r.open));
    }
  }
}

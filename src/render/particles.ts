// Cube particles (intention splashes and block chips) in a single InstancedMesh.

import { fx } from '../core/fx';
import * as THREE from 'three';
import { pal } from '../content/palette';
import { HEART_PICKUP } from '../content/heart-art';

/** A burst mote lives between these many seconds. */
const BURST_LIFE_MIN = 0.35;
const BURST_LIFE_MAX = 0.75;

type CratePiece = { x: number; y: number; z: number; sx: number; sy: number; sz: number; yaw: number; lid: boolean; low: boolean };

interface P {
  x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; s: number; calm?: boolean;
  /** A streak: a thin box `len` blocks long, laid along (ux, uy, uz). */
  len?: number; ux?: number; uy?: number; uz?: number;
  crate?: CratePiece;
}

/** One mote with its own velocity and life (no spread): `len` and `dir` make it a streak laid along `dir`. */
export interface MoteSpec {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  color: number; size: number; life: number; calm?: boolean;
  len?: number; dir?: { x: number; y: number; z: number };
}

export interface HeartCell { i: number; j: number; shade: number }

export function heartCells(): HeartCell[] {
  const art = HEART_PICKUP.red;
  const base = new THREE.Color(pal(art.palette.f));
  const cells: HeartCell[] = [];
  art.rows.forEach((r, j) => [...r].forEach((ch, i) => {
    const token = art.palette[ch];
    if (!token) return;
    const c = new THREE.Color(pal(token));
    cells.push({ i, j, shade: Math.min(1, (c.r + c.g + c.b) / (base.r + base.g + base.b)) });
  }));
  return cells;
}

export function heartGeometry(): THREE.BufferGeometry {
  const rows = HEART_PICKUP.red.rows;
  const w = Math.max(...rows.map(r => r.length)), h = rows.length, c = 1 / w;
  const parts = heartCells().map(({ i, j, shade }) => {
    const g = new THREE.BoxGeometry(c, c, c).toNonIndexed();
    g.translate((i - (w - 1) / 2) * c, ((h - 1) / 2 - j) * c, 0);
    const n = g.getAttribute('position').count;
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(n * 3).fill(shade), 3));
    return g;
  });
  const total = parts.reduce((k, g) => k + g.getAttribute('position').count, 0);
  const pos = new Float32Array(total * 3), col = new Float32Array(total * 3);
  let at = 0;
  for (const g of parts) {
    pos.set(g.getAttribute('position').array as Float32Array, at);
    col.set(g.getAttribute('color').array as Float32Array, at);
    at += g.getAttribute('position').count * 3;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}

export class Particles {
  private list: P[] = [];
  private mesh: THREE.InstancedMesh;
  private m = new THREE.Matrix4();
  private c = new THREE.Color();
  private heartList: P[] = [];
  private heartRgb: number[] = [];
  private heartMesh: THREE.InstancedMesh;
  private heartColors: Float32Array;
  private q = new THREE.Quaternion();
  private up = new THREE.Vector3(0, 1, 0);
  private v = new THREE.Vector3();
  private k = new THREE.Vector3();
  private zAxis = new THREE.Vector3(0, 0, 1);
  private crateAxis = new THREE.Vector3(1, 0, 0);
  private crateRotation = new THREE.Quaternion();

  constructor(scene: THREE.Scene, private max = 600, private maxHearts = 120) {
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    scene.add(this.mesh);
    this.colors = new Float32Array(max * 3);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(this.colors, 3);
    this.heartMesh = new THREE.InstancedMesh(heartGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true }), maxHearts);
    this.heartMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.heartMesh.frustumCulled = false;
    this.heartMesh.count = 0;
    scene.add(this.heartMesh);
    this.heartColors = new Float32Array(maxHearts * 3);
    this.heartMesh.instanceColor = new THREE.InstancedBufferAttribute(this.heartColors, 3);
  }
  private colors: Float32Array;
  private rgb: number[] = [];

  get heartCount() { return this.heartList.length; }

  /** Drops every mote (a passage between worlds). */
  clear() {
    this.list = [];
    this.rgb = [];
    this.mesh.count = 0;
    this.heartList = [];
    this.heartRgb = [];
    this.heartMesh.count = 0;
  }

  /** Releases a transient scene's particle buffers and materials. */
  dispose() {
    this.clear();
    for (const mesh of [this.mesh, this.heartMesh]) {
      mesh.removeFromParent();
      mesh.dispose();
      mesh.geometry.dispose();
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) material.dispose();
    }
  }

  hearts(x: number, y: number, z: number, color: number, n: number, radius = 0.5, size = 0.2) {
    for (let i = 0; i < n; i++) {
      if (this.heartList.length >= this.maxHearts) { this.heartList.shift(); this.heartRgb.shift(); }
      const a = (i / n + fx.random() * 0.3) * Math.PI * 2, out = 0.3 + fx.random() * 0.4;
      const life = 0.8 + fx.random() * 0.5;
      this.heartList.push({
        x: x + Math.cos(a) * radius, y: y + (fx.random() - 0.5) * radius * 0.6, z: z + Math.sin(a) * radius,
        vx: Math.cos(a) * out, vy: 0.9 + fx.random() * 0.6, vz: Math.sin(a) * out,
        life, max: life, s: size * (0.8 + fx.random() * 0.4), calm: true,
      });
      this.heartRgb.push(color);
    }
  }

  /**
   * A burst of cubes from a point. `calm` motes feel no gravity (light, not matter: DECISIONS §7.3). Returns the life of
   * the longest mote it made, in seconds (0 for none): the time after which the burst is gone (issue #1090).
   */
  burst(x: number, y: number, z: number, color: number, n: number, speed = 3, size = 0.08, calm = false): number {
    let longest = 0;
    for (let i = 0; i < n; i++) {
      if (this.list.length >= this.max) { this.list.shift(); this.rgb.shift(); }
      const life = BURST_LIFE_MIN + fx.random() * (BURST_LIFE_MAX - BURST_LIFE_MIN);
      longest = Math.max(longest, life);
      this.list.push({
        x, y, z,
        vx: (fx.random() - 0.5) * 2 * speed, vy: fx.random() * speed * 1.2, vz: (fx.random() - 0.5) * 2 * speed,
        life, max: life, s: size * (0.6 + fx.random() * 0.8), calm,
      });
      this.rgb.push(color);
    }
    return longest;
  }

  crateShatter(x: number, y: number, z: number, colors: readonly [number, number, number]): number {
    const count = 12;
    const life = 0.65;
    for (let i = 0; i < count; i++) {
      const a = i * Math.PI * 2 / count;
      const side = i % 2 === 0 ? 1 : -1;
      const dx = Math.cos(a), dz = Math.sin(a);
      const pitch = side * 0.45, length = 0.34 + 0.09 * (i % 3);
      const norm = Math.hypot(dx, pitch, dz);
      this.mote({
        x: x + dx * 0.35, y: y + side * 0.31, z: z + dz * 0.35,
        vx: dx * 2.4, vy: 2.3 + i % 4 * 0.45, vz: dz * 2.4,
        color: colors[i % 3], size: 0.09, life, calm: false,
        len: length, dir: { x: dz / norm, y: pitch / norm, z: -dx / norm },
      });
    }
    return Math.max(life, this.burstRamp(x, y, z, colors, 8, 2.8, 0.07));
  }

  crateOpen(x: number, y: number, z: number, colors: readonly [number, number, number], face?: { x: number; y: number; z: number }, low = false): number {
    const life = 0.85;
    const yaw = face && (face.x || face.z) ? Math.atan2(face.x, face.z) : 0;
    const add = (px: number, py: number, pz: number, sx: number, sy: number, sz: number, shade: number, lid = false) => {
      if (this.list.length >= this.max) { this.list.shift(); this.rgb.shift(); }
      this.list.push({ x, y, z, vx: 0, vy: 0, vz: 0, life, max: life, s: 1, calm: true,
        crate: { x: px, y: py, z: pz, sx, sy, sz, yaw, lid, low } });
      this.rgb.push(colors[shade]);
    };
    add(0, -0.4375, 0, 1, 0.125, 1, 1);
    add(-0.434, 0, 0, 0.118, 0.75, 0.75, 0);
    add(0.434, 0, 0, 0.118, 0.75, 0.75, 1);
    add(0, 0, -0.434, 0.986, 0.75, 0.118, 1);
    add(0, 0, 0.434, 0.986, 0.75, 0.118, 0);
    for (let i = 0; i < 3; i++) add((i - 1) * 0.333, 0.4375, 0, 0.315, 0.125, 1, i % 2 ? 0 : 2, true);
    for (const edge of [-0.4375, 0.4375]) add(0, 0.39, edge, 1, 0.06, 0.125, 1, true);
    for (const side of [-1, 1]) {
      for (const edge of [-0.415, 0.415]) {
        add(edge, 0, side * 0.497, 0.125, 0.75, 0.006, edge < 0 ? 2 : 1);
        add(side * 0.497, 0, edge, 0.006, 0.75, 0.125, edge < 0 ? 2 : 1);
      }
      for (const row of [-0.32, -0.125, 0.125, 0.32]) {
        const rail = Math.abs(row) > 0.3;
        const shade = row > 0.3 ? 2 : 1;
        const h = rail ? 0.11 : 0.03125;
        add(0, row, side * 0.497, 0.705, h, 0.006, shade);
        add(side * 0.497, row, 0, 0.006, h, 0.705, shade);
      }
    }
    return life;
  }

  /** One mote exactly as given (Irimi's aura and speed streaks, issue #306). */
  mote(m: MoteSpec) {
    if (this.list.length >= this.max) { this.list.shift(); this.rgb.shift(); }
    const p: P = { x: m.x, y: m.y, z: m.z, vx: m.vx, vy: m.vy, vz: m.vz, life: m.life, max: m.life, s: m.size, calm: m.calm ?? true };
    if (m.len && m.dir) { p.len = m.len; p.ux = m.dir.x; p.uy = m.dir.y; p.uz = m.dir.z; }
    this.list.push(p);
    this.rgb.push(m.color);
  }

  /**
   * Motes that drift in from a ring around a point and arrive there when `life` runs out (an omen
   * gathering). `floor` is the height of the ground under the point: no mote starts below floor + 0.1.
   */
  gather(x: number, y: number, z: number, color: number, n: number, radius: number, life: number, size = 0.05, floor = -Infinity) {
    for (let i = 0; i < n; i++) {
      if (this.list.length >= this.max) { this.list.shift(); this.rgb.shift(); }
      const a = fx.random() * Math.PI * 2;
      const sx = x + Math.cos(a) * radius, sy = Math.max(floor + 0.1, y + (fx.random() - 0.5) * radius), sz = z + Math.sin(a) * radius;
      this.list.push({
        x: sx, y: sy, z: sz,
        vx: (x - sx) / life, vy: (y - sy) / life, vz: (z - sz) / life,
        life, max: life, s: size * (0.6 + fx.random() * 0.8), calm: true,
      });
      this.rgb.push(color);
    }
  }

  /** Matter chips in a material's ramp, split 50 % base, 30 % dark, 20 % hi (DECISIONS §7.3). */
  burstRamp(x: number, y: number, z: number, colors: readonly [number, number, number], n: number, speed = 3, size = 0.08) {
    const counts = rampSplit(n);
    let longest = 0;
    for (let k = 0; k < 3; k++) if (counts[k] > 0) longest = Math.max(longest, this.burst(x, y, z, colors[k], counts[k], speed, size));
    return longest;
  }

  update(dt: number, eye?: { x: number; z: number }) {
    this.updateHearts(dt, eye);
    let n = 0;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.life -= dt;
      if (p.life <= 1e-9) { this.list.splice(i, 1); this.rgb.splice(i, 1); continue; }
      if (!p.calm) p.vy -= 18 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    }
    for (let i = 0; i < this.list.length; i++) {
      const p = this.list[i];
      const s = p.s * Math.min(1, p.life / p.max * 2);
      if (p.crate) {
        const c = p.crate;
        const t = 1 - p.life / p.max;
        const open = Math.min(1, t / 0.48);
        const angle = -Math.PI * 0.49 * (1 - (1 - open) ** 3);
        const settle = Math.max(0, 1 - Math.max(0, t - 0.58) / 0.42);
        const scale = settle * (c.low ? 1 - open * 0.5 : 1);
        let cy = c.y, cz = c.z;
        this.q.setFromAxisAngle(this.up, c.yaw);
        if (c.lid) {
          const dy = c.y - 0.4375, dz = c.z + 0.4375;
          cy = 0.4375 + dy * Math.cos(angle) - dz * Math.sin(angle);
          cz = -0.4375 + dy * Math.sin(angle) + dz * Math.cos(angle);
          this.crateRotation.setFromAxisAngle(this.crateAxis, angle);
        }
        this.v.set(c.x * scale, (cy + 0.5) * scale, cz * scale).applyQuaternion(this.q);
        this.v.add(this.k.set(p.x, p.y - 0.5, p.z));
        if (c.lid) this.q.multiply(this.crateRotation);
        this.m.compose(this.v, this.q, this.k.set(c.sx * scale, c.sy * scale, c.sz * scale));
      } else if (p.len) {
        // a streak keeps its thickness and shortens as it fades
        this.q.setFromUnitVectors(this.zAxis, this.v.set(p.ux!, p.uy!, p.uz!));
        this.m.compose(this.v.set(p.x, p.y, p.z), this.q, this.k.set(p.s, p.s, p.len * Math.min(1, p.life / p.max * 2)));
      } else this.m.makeScale(s, s, s).setPosition(p.x, p.y, p.z);
      this.mesh.setMatrixAt(n, this.m);
      this.c.setHex(this.rgb[i]);
      this.colors[n * 3] = this.c.r; this.colors[n * 3 + 1] = this.c.g; this.colors[n * 3 + 2] = this.c.b;
      n++;
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
  }

  private updateHearts(dt: number, eye?: { x: number; z: number }) {
    for (let i = this.heartList.length - 1; i >= 0; i--) {
      const p = this.heartList[i];
      p.life -= dt;
      if (p.life <= 0) { this.heartList.splice(i, 1); this.heartRgb.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    }
    for (let i = 0; i < this.heartList.length; i++) {
      const p = this.heartList[i];
      const s = p.s * Math.min(1, p.life / p.max * 3);
      const yaw = eye ? Math.atan2(eye.x - p.x, eye.z - p.z) : 0;
      this.q.setFromAxisAngle(this.up, yaw);
      this.m.compose(this.v.set(p.x, p.y, p.z), this.q, this.k.set(s, s, s));
      this.heartMesh.setMatrixAt(i, this.m);
      this.c.setHex(this.heartRgb[i]);
      this.heartColors[i * 3] = this.c.r; this.heartColors[i * 3 + 1] = this.c.g; this.heartColors[i * 3 + 2] = this.c.b;
    }
    this.heartMesh.count = this.heartList.length;
    this.heartMesh.instanceMatrix.needsUpdate = true;
    this.heartMesh.instanceColor!.needsUpdate = true;
  }
}

/** Splits `n` matter chips over a ramp's [base, dark, hi]: 50 %, 30 %, 20 % (DECISIONS §7.3). */
export function rampSplit(n: number): [number, number, number] {
  const base = Math.round(n * 0.5), dark = Math.round(n * 0.3);
  return [base, dark, Math.max(0, n - base - dark)];
}

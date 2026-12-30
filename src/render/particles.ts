// Cube particles (intention splashes and block chips) in a single InstancedMesh.

import { fx } from '../core/fx';
import * as THREE from 'three';
import { pal } from '../content/palette';
import { HEART_PICKUP } from '../content/heart-art';
import { CrateOpenings } from './crate-opening';
import { CosmeticParticles } from './cosmetic-particles';
import { particleRung, remainingCosmetics, type ParticleRung } from './particle-budget';
import type { VoxelSpace } from '../world/space';

/** A burst mote lives between these many seconds. */
const BURST_LIFE_MIN = 0.35;
const BURST_LIFE_MAX = 0.75;

interface P {
  x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; s: number; calm: boolean; color: number; stamp: number;
  /** A streak: a thin box `len` blocks long, laid along (ux, uy, uz). */
  len: number; ux: number; uy: number; uz: number;
}

const newSlot = (): P => ({
  x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 0, s: 0, calm: false, color: 0, stamp: 0,
  len: 0, ux: 0, uy: 0, uz: 0,
});

function takeSlot(active: P[], free: P[], stamp: number) {
  const part = (free.pop() ?? active.shift())!;
  part.len = part.ux = part.uy = part.uz = 0;
  part.stamp = stamp;
  active.push(part);
  return part;
}

function advanceSlots(active: P[], free: P[], dt: number, threshold: number) {
  let n = 0;
  for (const p of active) {
    p.life -= dt;
    if (p.life <= threshold) { free.push(p); continue; }
    if (!p.calm) p.vy -= 18 * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    active[n++] = p;
  }
  active.length = n;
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
  private readonly list: P[] = [];
  private readonly free: P[];
  private mesh: THREE.InstancedMesh;
  private m = new THREE.Matrix4();
  private c = new THREE.Color();
  private readonly heartList: P[] = [];
  private readonly freeHearts: P[];
  private heartMesh: THREE.InstancedMesh;
  private heartColors: Float32Array;
  private q = new THREE.Quaternion();
  private up = new THREE.Vector3(0, 1, 0);
  private v = new THREE.Vector3();
  private k = new THREE.Vector3();
  private zAxis = new THREE.Vector3(0, 0, 1);
  readonly crateOpenings: CrateOpenings;
  readonly cosmetics: CosmeticParticles;
  private cosmeticRung: ParticleRung = 0;
  private particleStamp = 0;

  constructor(scene: THREE.Scene, private max = 600, private maxHearts = 120) {
    this.free = Array.from({ length: max }, newSlot);
    this.freeHearts = Array.from({ length: maxHearts }, newSlot);
    this.crateOpenings = new CrateOpenings(scene);
    this.cosmetics = new CosmeticParticles(scene);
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

  get heartCount() { return this.heartList.length; }
  get protectedParticleCount() { return this.list.length + this.heartList.length; }
  get particleCapacity() { return this.max + this.maxHearts; }
  get cosmeticLimit() {
    return remainingCosmetics(this.cosmeticRung, this.particleCapacity, this.protectedParticleCount);
  }

  setCosmeticRung(value: number) { this.cosmeticRung = particleRung(value); }

  presentCosmetics(camera: THREE.Camera, heightPx: number, reducedMotion: boolean) {
    this.cosmetics.present(camera, heightPx, this.cosmeticLimit, Math.max(0, this.particleCapacity - this.protectedParticleCount), reducedMotion);
  }

  /** Drops every mote (a passage between worlds). */
  clear() {
    this.crateOpenings.clear();
    this.cosmetics.clear();
    this.free.push(...this.list);
    this.list.length = 0;
    this.mesh.count = 0;
    this.freeHearts.push(...this.heartList);
    this.heartList.length = 0;
    this.heartMesh.count = 0;
  }

  /** Releases a transient scene's particle buffers and materials. */
  dispose() {
    this.clear();
    this.cosmetics.dispose();
    for (const mesh of [this.mesh, this.heartMesh]) {
      mesh.removeFromParent();
      mesh.dispose();
      mesh.geometry.dispose();
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) material.dispose();
    }
  }

  hearts(x: number, y: number, z: number, color: number, n: number, radius = 0.5, size = 0.2) {
    if (!this.maxHearts) return;
    for (let i = 0; i < n; i++) {
      const a = (i / n + fx.random() * 0.3) * Math.PI * 2, out = 0.3 + fx.random() * 0.4;
      const life = 0.8 + fx.random() * 0.5;
      const p = takeSlot(this.heartList, this.freeHearts, ++this.particleStamp);
      p.x = x + Math.cos(a) * radius; p.y = y + (fx.random() - 0.5) * radius * 0.6; p.z = z + Math.sin(a) * radius;
      p.vx = Math.cos(a) * out; p.vy = 0.9 + fx.random() * 0.6; p.vz = Math.sin(a) * out;
      p.life = p.max = life; p.s = size * (0.8 + fx.random() * 0.4); p.calm = true; p.color = color;
    }
  }

  /**
   * A burst of cubes from a point. `calm` motes feel no gravity (light, not matter: DECISIONS §7.3). Returns the life of
   * the longest mote it made, in seconds (0 for none): the time after which the burst is gone (issue #1090).
   */
  burst(x: number, y: number, z: number, color: number, n: number, speed = 3, size = 0.08, calm = false): number {
    if (!this.max) return 0;
    let longest = 0;
    for (let i = 0; i < n; i++) {
      const life = BURST_LIFE_MIN + fx.random() * (BURST_LIFE_MAX - BURST_LIFE_MIN);
      longest = Math.max(longest, life);
      const p = takeSlot(this.list, this.free, ++this.particleStamp);
      p.x = x; p.y = y; p.z = z;
      p.vx = (fx.random() - 0.5) * 2 * speed; p.vy = fx.random() * speed * 1.2; p.vz = (fx.random() - 0.5) * 2 * speed;
      p.life = p.max = life; p.s = size * (0.6 + fx.random() * 0.8); p.calm = calm; p.color = color;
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

  crateOpen(world: VoxelSpace, x: number, y: number, z: number, id: number, material: THREE.Material, face?: { x: number; y: number; z: number }): number {
    return this.crateOpenings.open(world, x, y, z, id, material, face);
  }

  /** One mote exactly as given (Irimi's aura and speed streaks, issue #306). */
  mote(m: MoteSpec) {
    if (!this.max) return;
    const p = takeSlot(this.list, this.free, ++this.particleStamp);
    p.x = m.x; p.y = m.y; p.z = m.z; p.vx = m.vx; p.vy = m.vy; p.vz = m.vz;
    p.life = p.max = m.life; p.s = m.size; p.calm = m.calm ?? true; p.color = m.color;
    if (m.len && m.dir) { p.len = m.len; p.ux = m.dir.x; p.uy = m.dir.y; p.uz = m.dir.z; }
  }

  /**
   * Motes that drift in from a ring around a point and arrive there when `life` runs out (an omen
   * gathering). `floor` is the height of the ground under the point: no mote starts below floor + 0.1.
   */
  gather(x: number, y: number, z: number, color: number, n: number, radius: number, life: number, size = 0.05, floor = -Infinity) {
    if (!this.max) return;
    for (let i = 0; i < n; i++) {
      const a = fx.random() * Math.PI * 2;
      const sx = x + Math.cos(a) * radius, sy = Math.max(floor + 0.1, y + (fx.random() - 0.5) * radius), sz = z + Math.sin(a) * radius;
      const p = takeSlot(this.list, this.free, ++this.particleStamp);
      p.x = sx; p.y = sy; p.z = sz;
      p.vx = (x - sx) / life; p.vy = (y - sy) / life; p.vz = (z - sz) / life;
      p.life = p.max = life; p.s = size * (0.6 + fx.random() * 0.8); p.calm = true; p.color = color;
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
    this.crateOpenings.update(dt);
    this.cosmetics.tick(dt);
    this.updateHearts(dt, eye);
    let n = 0;
    advanceSlots(this.list, this.free, dt, 1e-9);
    for (let i = 0; i < this.list.length; i++) {
      const p = this.list[i];
      const s = p.s * Math.min(1, p.life / p.max * 2);
      if (p.len) {
        // a streak keeps its thickness and shortens as it fades
        this.q.setFromUnitVectors(this.zAxis, this.v.set(p.ux, p.uy, p.uz));
        this.m.compose(this.v.set(p.x, p.y, p.z), this.q, this.k.set(p.s, p.s, p.len * Math.min(1, p.life / p.max * 2)));
      } else this.m.makeScale(s, s, s).setPosition(p.x, p.y, p.z);
      this.mesh.setMatrixAt(n, this.m);
      this.c.setHex(p.color);
      this.colors[n * 3] = this.c.r; this.colors[n * 3 + 1] = this.c.g; this.colors[n * 3 + 2] = this.c.b;
      n++;
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
  }

  private updateHearts(dt: number, eye?: { x: number; z: number }) {
    advanceSlots(this.heartList, this.freeHearts, dt, 0);
    for (let i = 0; i < this.heartList.length; i++) {
      const p = this.heartList[i];
      const s = p.s * Math.min(1, p.life / p.max * 3);
      const yaw = eye ? Math.atan2(eye.x - p.x, eye.z - p.z) : 0;
      this.q.setFromAxisAngle(this.up, yaw);
      this.m.compose(this.v.set(p.x, p.y, p.z), this.q, this.k.set(s, s, s));
      this.heartMesh.setMatrixAt(i, this.m);
      this.c.setHex(p.color);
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

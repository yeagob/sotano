import * as THREE from 'three';
import { pal } from '../../content/palette';
import type { SkyActor, Vec3 } from '../types';
import { wardOf } from '../creatures/ward';

export const WARD_REACH = 0.72;
export const WARD_RISE = 0.06;
export const WARD_HOLD = 0.2;
export const WARD_FALL = 0.26;
export const WARD_SPREAD = 0.2;
export const WARD_FLASH_GAP = 0.34;
const FLASH = 0.16;
const RIPPLE = 0.13;

interface Plate { x: number; y: number; z: number; tx: number; ty: number; tz: number; size: number }

let cached: readonly Plate[] | null = null;

export function wardPlates(): readonly Plate[] {
  if (cached) return cached;
  const geo = new THREE.IcosahedronGeometry(1, 4), pos = geo.getAttribute('position');
  const seen = new Map<string, THREE.Vector3>();
  for (let i = 0; i < pos.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(pos, i).normalize();
    const key = `${Math.round(v.x * 1e4)},${Math.round(v.y * 1e4)},${Math.round(v.z * 1e4)}`;
    if (!seen.has(key)) seen.set(key, v);
  }
  geo.dispose();
  const all = [...seen.values()];
  cached = all.map(v => {
    let near = all[0], best = Infinity;
    for (const o of all) {
      const d = o.distanceToSquared(v);
      if (d > 1e-6 && d < best) { best = d; near = o; }
    }
    const t = near.clone().sub(v);
    t.addScaledVector(v, -t.dot(v)).normalize();
    return { x: v.x, y: v.y, z: v.z, tx: t.x, ty: t.y, tz: t.z, size: 1.1 * Math.sqrt(best) / Math.sqrt(3) };
  });
  return cached;
}

function hex(k: number, r: number, z: number, out: number[]) {
  const a = (k + 0.5) * Math.PI / 3;
  out.push(Math.cos(a) * r, Math.sin(a) * r, z);
}

function rimGeometry(): THREE.BufferGeometry {
  const p: number[] = [], c: number[] = [];
  const quad = (k: number, r0: number, z0: number, r1: number, z1: number, shade: number) => {
    hex(k, r0, z0, p); hex(k + 1, r0, z0, p); hex(k + 1, r1, z1, p);
    hex(k, r0, z0, p); hex(k + 1, r1, z1, p); hex(k, r1, z1, p);
    for (let i = 0; i < 6; i++) c.push(shade, shade, shade);
  };
  for (let k = 0; k < 6; k++) {
    const lit = 0.72 + 0.28 * Math.max(0, Math.sin((k + 1) * Math.PI / 3));
    quad(k, 0.97, -0.05, 0.9, 0.09, lit * 0.82);
    quad(k, 0.9, 0.09, 0.8, 0.09, lit);
    quad(k, 0.8, 0.09, 0.74, 0, lit * 0.62);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return g;
}

function paneGeometry(): THREE.BufferGeometry {
  const p: number[] = [], c: number[] = [];
  for (let k = 0; k < 6; k++) {
    p.push(0, 0, 0.05); hex(k, 0.76, 0, p); hex(k + 1, 0.76, 0, p);
    const s = 0.86 + 0.14 * Math.cos((k - 1) * Math.PI / 3);
    c.push(1, 1, 1, s, s, s, s, s, s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return g;
}

export class WardView {
  private readonly plates = wardPlates();
  private readonly group = new THREE.Group();
  private readonly rim: THREE.InstancedMesh;
  private readonly pane: THREE.InstancedMesh;
  private readonly start: Float32Array;
  private readonly until: Float32Array;
  private readonly power: Float32Array;
  private readonly flash: Float32Array;
  private clock = 0;
  private readonly m = new THREE.Matrix4();
  private readonly c = new THREE.Color();
  private readonly dark = new THREE.Color(pal('sky.ward.rim'));
  private readonly pale = new THREE.Color(pal('sky.ward.body'));
  private readonly hot = new THREE.Color(pal('sky.ward.hi'));

  constructor(private readonly root: THREE.Object3D) {
    const n = this.plates.length;
    this.rim = new THREE.InstancedMesh(rimGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), n);
    this.pane = new THREE.InstancedMesh(paneGeometry(), new THREE.MeshBasicMaterial({
      vertexColors: true, transparent: true, opacity: 0.56, depthWrite: false, side: THREE.DoubleSide,
    }), n);
    this.start = new Float32Array(n).fill(-1);
    this.until = new Float32Array(n).fill(-1);
    this.power = new Float32Array(n);
    this.flash = new Float32Array(n).fill(-10);
    for (const mesh of [this.rim, this.pane]) {
      mesh.count = 0;
      mesh.frustumCulled = false;
      for (let i = 0; i < n; i++) mesh.setColorAt(i, this.pale);
      this.group.add(mesh);
    }
    this.pane.renderOrder = 1;
    this.group.visible = false;
    root.add(this.group);
  }

  get lit(): number { return this.rim.count; }

  hit(a: SkyActor, at: Vec3) {
    const w = wardOf(a.body);
    let dx = (at.x - w.x) / w.rx, dy = (at.y - w.y) / w.ry, dz = (at.z - w.z) / w.rx;
    const l = Math.hypot(dx, dy, dz) || 1;
    dx /= l; dy /= l; dz /= l;
    for (let i = 0; i < this.plates.length; i++) {
      const p = this.plates[i];
      const angle = Math.acos(Math.max(-1, Math.min(1, p.x * dx + p.y * dy + p.z * dz)));
      if (angle > WARD_REACH) continue;
      const far = angle / WARD_REACH, arrive = this.clock + far * WARD_SPREAD;
      const power = 1 - 0.4 * far * far;
      if (this.until[i] <= this.clock) { this.start[i] = arrive; this.power[i] = power; }
      else this.power[i] = Math.max(this.power[i], power);
      this.until[i] = Math.max(this.until[i], arrive + WARD_HOLD + WARD_FALL);
      if (arrive - this.flash[i] >= WARD_FLASH_GAP) this.flash[i] = arrive;
    }
    this.draw(a);
  }

  update(dt: number, a: SkyActor) {
    this.clock += dt;
    if (this.group.visible) this.draw(a);
  }

  private draw(a: SkyActor) {
    const w = wardOf(a.body), r = (w.rx + w.ry) / 2;
    const x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3();
    let n = 0, alive = false;
    for (let i = 0; i < this.plates.length; i++) {
      if (this.until[i] <= this.clock) continue;
      alive = true;
      const t = this.clock - this.start[i];
      if (t < 0) continue;
      const p = this.plates[i];
      const up = Math.min(1, t / WARD_RISE), down = Math.min(1, (this.until[i] - this.clock) / WARD_FALL);
      const s = Math.max(1e-3, up * (2 - up) * down * (2 - down) * this.power[i]);
      const lit = this.clock - this.flash[i], flash = lit < 0 ? 0 : Math.max(0, 1 - lit / FLASH);
      const sink = RIPPLE * flash * this.power[i];
      z.set(p.x / w.rx, p.y / w.ry, p.z / w.rx).normalize();
      x.set(p.tx, p.ty, p.tz);
      x.addScaledVector(z, -x.dot(z)).normalize();
      y.crossVectors(z, x);
      const size = p.size * r * s;
      this.m.makeBasis(x.multiplyScalar(size), y.multiplyScalar(size), z);
      this.m.elements[8] *= size; this.m.elements[9] *= size; this.m.elements[10] *= size;
      z.normalize();
      this.m.setPosition(p.x * w.rx - z.x * sink, p.y * w.ry - z.y * sink, p.z * w.rx - z.z * sink);
      this.rim.setMatrixAt(n, this.m);
      this.pane.setMatrixAt(n, this.m);
      this.rim.setColorAt(n, this.c.copy(this.dark).lerp(this.hot, flash));
      this.pane.setColorAt(n, this.c.copy(this.pale).lerp(this.hot, flash));
      n++;
    }
    this.rim.count = this.pane.count = n;
    for (const mesh of [this.rim, this.pane]) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    this.group.position.set(w.x, w.y, w.z);
    this.group.visible = alive && !a.parked;
  }

  dispose() {
    this.root.remove(this.group);
    for (const mesh of [this.rim, this.pane]) {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
      mesh.dispose();
    }
  }
}

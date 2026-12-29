import * as THREE from 'three';
import { pal } from '../content/palette';
import { fadeNearCamera } from './near-fade';

export const RESONANCE_COLOR = pal('path.mind.glow');
export const RESONANCE_RINGS_MAX = 3;
const RING_HZ = 1.4;
const RING_FROM = 1.4, RING_TO = 3.4;
const RING_RADIUS_MAX = 1;
const RING_OPENS = 0.25;
const THREAD_REACH = 10;
const THREAD_PARTS = 8;
const THREAD_WIDTH = 0.018;
const THREAD_SWAY = 0.22;
const FORWARD = new THREE.Vector3(0, 0, 1);

interface Ringing { pos: THREE.Vector3; dir: THREE.Vector3; size: number; age: number; others: number }

export const ringCount = (others: number): number => Math.min(RESONANCE_RINGS_MAX, Math.max(0, others));

export class ResonanceView {
  private rings: THREE.InstancedMesh;
  private threads: THREE.InstancedMesh;
  private flying: Ringing[] = [];
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private s = new THREE.Vector3();
  private c = new THREE.Color();
  private a = new THREE.Vector3();
  private b = new THREE.Vector3();
  private side = new THREE.Vector3();
  private lift = new THREE.Vector3();

  constructor(scene: THREE.Scene, private max: number) {
    const material = () => fadeNearCamera(new THREE.MeshBasicMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    }));
    const inst = (geometry: THREE.BufferGeometry, cap: number) => {
      const mesh = new THREE.InstancedMesh(geometry, material(), cap);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
      mesh.frustumCulled = false;
      mesh.count = 0;
      scene.add(mesh);
      return mesh;
    };
    this.rings = inst(new THREE.TorusGeometry(1, 0.05, 4, 20), max * RESONANCE_RINGS_MAX);
    this.threads = inst(new THREE.BoxGeometry(1, 1, 1), max * THREAD_PARTS);
  }

  begin() { this.flying.length = 0; }

  add(pos: THREE.Vector3, vel: THREE.Vector3, size: number, age: number, others: number) {
    if (this.flying.length < this.max) this.flying.push({ pos, dir: vel.clone().normalize(), size, age, others });
  }

  end() {
    let r = 0, k = 0;
    for (let i = 0; i < this.flying.length; i++) {
      const f = this.flying[i];
      const rings = ringCount(f.others);
      const open = Math.min(1, f.age / RING_OPENS);
      this.q.setFromUnitVectors(FORWARD, f.dir);
      for (let j = 0; j < rings; j++) {
        const phase = (f.age * RING_HZ + j / rings) % 1;
        const radius = Math.min(RING_RADIUS_MAX, f.size * (RING_FROM + (RING_TO - RING_FROM) * phase)) * open;
        this.rings.setMatrixAt(r, this.m.compose(f.pos, this.q, this.s.setScalar(radius)));
        this.rings.setColorAt(r++, this.c.setHex(RESONANCE_COLOR).multiplyScalar(Math.sin(Math.PI * Math.min(1, phase + 0.15))));
      }
      const next = this.nearestAfter(i);
      if (next) k = this.thread(f, next, k);
    }
    this.rings.count = r;
    this.threads.count = k;
    for (const mesh of [this.rings, this.threads]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    }
  }

  private nearestAfter(i: number): Ringing | null {
    let best: Ringing | null = null, reach = THREAD_REACH * THREAD_REACH;
    for (let j = i + 1; j < this.flying.length; j++) {
      const d = this.flying[i].pos.distanceToSquared(this.flying[j].pos);
      if (d < reach && d > 1e-4) { reach = d; best = this.flying[j]; }
    }
    return best;
  }

  private thread(from: Ringing, to: Ringing, k: number): number {
    const along = this.lift.copy(to.pos).sub(from.pos);
    const length = along.length();
    along.divideScalar(length);
    this.side.crossVectors(along, Math.abs(along.y) > 0.9 ? FORWARD : THREE.Object3D.DEFAULT_UP).normalize();
    const rise = this.lift.crossVectors(this.side, along);
    const sway = Math.min(THREAD_SWAY, length * 0.15);
    const point = (part: number, out: THREE.Vector3) => {
      const t = part / THREAD_PARTS, bend = Math.sin(Math.PI * t) * sway;
      return out.copy(from.pos).lerp(to.pos, t)
        .addScaledVector(this.side, bend * Math.sin(part * 2.7 + from.age * 9))
        .addScaledVector(rise, bend * Math.cos(part * 4.1 + from.age * 7));
    };
    for (let part = 0; part < THREAD_PARTS; part++) {
      point(part, this.a);
      point(part + 1, this.b);
      const piece = this.a.distanceTo(this.b);
      const mid = this.a.clone().lerp(this.b, 0.5);
      this.q.setFromUnitVectors(FORWARD, this.b.sub(this.a).normalize());
      this.threads.setMatrixAt(k, this.m.compose(mid, this.q, this.s.set(THREAD_WIDTH, THREAD_WIDTH, piece)));
      this.threads.setColorAt(k++, this.c.setHex(RESONANCE_COLOR));
    }
    return k;
  }

  dispose() {
    for (const mesh of [this.rings, this.threads]) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
  }
}

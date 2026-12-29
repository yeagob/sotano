// The mountain borrows the Sky's slender wind strokes, not the force it applies to the body.
import * as THREE from 'three';
import { publishInstances } from './packed-instances';
import { pal } from '../content/palette';
import { hash3 } from '../core/rng';
import { clamp01, smoothBand } from './outer-climate';

const VISIBLE_MAX = 24;
const GUST_SECONDS = 3;

export function mountainGust(seed: number, time: number): number {
  const phase = Math.max(0, time) / GUST_SECONDS;
  const n = Math.floor(phase), f = smoothBand(0, 1, phase - n);
  const a = hash3(seed, n, 677, 11) * Math.PI * 2;
  const b = hash3(seed, n + 1, 677, 11) * Math.PI * 2;
  const turn = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + turn * f;
}

export class OuterWindView {
  private readonly mat = new THREE.MeshBasicMaterial({
    color: pal('cold.white'), transparent: true, opacity: 0, depthWrite: false,
  });
  private readonly mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), this.mat, VISIBLE_MAX);
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly p = new THREE.Vector3();
  private readonly s = new THREE.Vector3();
  private readonly up = new THREE.Vector3(0, 1, 0);

  constructor(private readonly root: THREE.Object3D) {
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    root.add(this.mesh);
  }

  update(eye: THREE.Vector3, seed: number, time: number, share: number, exposure: number, reduced: boolean, lightweight: boolean, limit?: number) {
    const strength = clamp01(share * exposure);
    this.mesh.visible = !reduced && strength > 0.008;
    if (!this.mesh.visible) return;
    this.mat.opacity = 0.47 * strength;
    const wind = mountainGust(seed, time);
    this.q.setFromAxisAngle(this.up, wind);
    const dx = Math.cos(wind), dz = -Math.sin(wind);
    let used = 0;
    const cap = lightweight ? VISIBLE_MAX / 2 : VISIBLE_MAX;
    const stride = limit === 6 || limit === 12 ? Math.max(1, cap / limit) : 1;
    for (let i = 0; i < cap; i += stride) {
      const t = time * 0.66 + i / cap, cycle = Math.floor(t), age = t - cycle;
      const x = (hash3(seed, i, cycle, 7) - 0.5) * 21 - dx * (0.50 - age) * 12;
      const y = (hash3(seed, i, cycle, 17) - 0.5) * 8.0;
      const z = (hash3(seed, i, cycle, 38) - 0.5) * 21 - dz * (0.50 - age) * 12;
      const d = Math.hypot(x, y, z);
      const k = smoothBand(0, 0.17, age) * (1 - smoothBand(0.65, 1, age)) * smoothBand(1.7, 3.1, d);
      if (k < 0.01) continue;
      this.m.compose(this.p.set(eye.x + x, eye.y + y, eye.z + z), this.q,
        this.s.set(0.75 * k, 0.035 * Math.sqrt(k), 0.033 * Math.sqrt(k)));
      this.mesh.setMatrixAt(used++, this.m);
    }
    publishInstances(this.mesh, used);
  }

  hide() { this.mesh.visible = false; }

  dispose() {
    this.root.remove(this.mesh);
    this.mesh.geometry.dispose();
    this.mat.dispose();
  }
}

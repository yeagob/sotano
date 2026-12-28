import * as THREE from 'three';

const BOX = 24;
const LAST = 3.2;
const SPREAD = 2.4;
const LIFT = 4.6;
const TURN = 2.4;

export const CRUMBLE_S = 8.4;

export interface CrumbleRoom { x: number; z: number; top: number }

const chance = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

export class Crumble {
  private readonly rest: Float32Array;
  private readonly centres: THREE.Vector3[] = [];
  private readonly away: THREE.Vector3[] = [];
  private readonly axes: THREE.Vector3[] = [];
  private readonly waits: number[] = [];
  private readonly spin = new THREE.Quaternion();
  private readonly at = new THREE.Vector3();
  private shown = 0;

  constructor(readonly geometry: THREE.BufferGeometry, room: CrumbleRoom, seed = 0) {
    const pos = geometry.getAttribute('position') as THREE.BufferAttribute;
    this.rest = Float32Array.from(pos.array);
    pos.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < pos.count; i += BOX) {
      const c = new THREE.Vector3();
      for (let k = i; k < i + BOX; k++) c.add(this.at.fromArray(this.rest, k * 3));
      c.divideScalar(BOX);
      const n = seed + i / BOX, low = Math.max(0, 1 - c.y);
      this.centres.push(c);
      this.away.push(new THREE.Vector3((c.x - room.x) * 0.3 + chance(n) - 0.5, 1, (c.z - room.z) * 0.3 + chance(n + 0.3) - 0.5).multiply(new THREE.Vector3(SPREAD, LIFT * (0.6 + 0.6 * chance(n + 0.5)), SPREAD)));
      this.axes.push(new THREE.Vector3(chance(n + 0.1) - 0.5, chance(n + 0.2) - 0.5, chance(n + 0.4) - 0.5).normalize());
      this.waits.push(Math.max(0, room.top - c.y) * 0.55 + chance(n + 0.7) * 1.4 + Math.min(1, low) * 0.5);
    }
  }

  set(seconds: number) {
    if (seconds === this.shown) return;
    this.shown = seconds;
    const pos = this.geometry.getAttribute('position') as THREE.BufferAttribute, out = pos.array as Float32Array;
    for (let b = 0; b < this.centres.length; b++) {
      const k = Math.min(1, Math.max(0, (seconds - this.waits[b]!) / LAST)), go = k * k, size = 1 - k * k * (3 - 2 * k);
      const c = this.centres[b]!, away = this.away[b]!;
      this.spin.setFromAxisAngle(this.axes[b]!, TURN * go);
      for (let v = b * BOX; v < (b + 1) * BOX; v++) {
        this.at.fromArray(this.rest, v * 3).sub(c).multiplyScalar(size).applyQuaternion(this.spin).add(c).addScaledVector(away, go);
        this.at.toArray(out, v * 3);
      }
    }
    pos.needsUpdate = true;
  }
}

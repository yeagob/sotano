import * as THREE from 'three';
import { raycastVoxels } from '../physics/raycast';

export const LIFE_HELIX_RADIUS = 1.75;
export const LIFE_HELIX_PITCH = 20;
export const LIFE_HELIX_RAMP = 2.1;
export const LIFE_HELIX_CONTACT_STEP = 0.14;
export const LIFE_HELIX_CONTACT_RADIUS = 0.085;
const TAU = Math.PI * 2;

export function lifeHelixAngle(time: number, distance: number, strand: number) {
  return TAU * (time - distance / LIFE_HELIX_PITCH) + Math.PI * strand;
}

export function lifeHelixBasis(forward: THREE.Vector3) {
  const side = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0));
  if (side.lengthSq() < 1e-10) side.set(1, 0, 0);
  side.normalize();
  return { side, up: side.clone().cross(forward).normalize() };
}

export function lifeHelixPoint(origin: THREE.Vector3, forward: THREE.Vector3, basis: ReturnType<typeof lifeHelixBasis>, time: number, distance: number, strand: number, out: THREE.Vector3) {
  const a = lifeHelixAngle(time, distance, strand);
  const radius = LIFE_HELIX_RADIUS * Math.min(1, Math.max(0, distance) / LIFE_HELIX_RAMP);
  return out.copy(origin).addScaledVector(forward, distance)
    .addScaledVector(basis.side, radius * Math.cos(a)).addScaledVector(basis.up, radius * Math.sin(a));
}

/** The mesh and contact sampling stop at the very same solid face. */
export function lifeHelixObstruction(a: THREE.Vector3, b: THREE.Vector3, solid: (x: number, y: number, z: number) => boolean, delta: THREE.Vector3) {
  delta.copy(b).sub(a);
  return raycastVoxels(solid, a.x, a.y, a.z, delta.x, delta.y, delta.z, delta.length());
}

export class LifeHelixCooldown {
  private due = new Map<number, number>();
  accept(target: number, now: number) {
    if (now + 1e-9 < (this.due.get(target) ?? -Infinity)) return false;
    this.due.set(target, now + 0.1);
    return true;
  }
  prune(now: number) {
    for (const [target, time] of this.due) if (now + 1e-9 >= time) this.due.delete(target);
  }
  clear() { this.due.clear(); }
}

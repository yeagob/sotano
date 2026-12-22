import * as THREE from 'three';
import { raycastVoxels } from '../physics/raycast';

export const LIFE_HELIX_RADIUS = 1.75;
export const LIFE_HELIX_CONTACT_STEP = 0.075;
export const LIFE_HELIX_CONTACT_RADIUS = 0.085;
const TAU = Math.PI * 2;

export function lifeHelixAngle(time: number, distance: number, strand: number, reach = 8) {
  return TAU * (time - 2 * distance / reach) + Math.PI * strand;
}

export function lifeHelixBasis(forward: THREE.Vector3) {
  const side = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0));
  if (side.lengthSq() < 1e-10) side.set(1, 0, 0);
  side.normalize();
  return { side, up: side.clone().cross(forward).normalize() };
}

/** Two opposite strands open once and converge exactly on a finite aim endpoint. */
export function lifeHelixPoint(origin: THREE.Vector3, forward: THREE.Vector3, basis: ReturnType<typeof lifeHelixBasis>, time: number, distance: number, strand: number, out: THREE.Vector3, reach = 8) {
  const z = THREE.MathUtils.clamp(distance, 0, reach);
  if (reach <= 1e-6) return out.copy(origin);
  const a = lifeHelixAngle(time,z,strand,reach);
  const u = z / reach;
  const radius = LIFE_HELIX_RADIUS * THREE.MathUtils.smoothstep(u, 0, 0.22) * (1 - THREE.MathUtils.smoothstep(u, 0.22, 1));
  return out.copy(origin).addScaledVector(forward, z)
    .addScaledVector(basis.side, radius * Math.cos(a)).addScaledVector(basis.up, radius * Math.sin(a));
}

/** The first projection hit by the central aim ray, before any blocking voxel. */
export function lifeHelixAimDepth(origin: THREE.Vector3, direction: THREE.Vector3, reach: number, solid: (x: number,y: number,z: number)=>boolean, actorAt?: (x: number,y: number,z: number)=>boolean) {
  const wall = raycastVoxels(solid,origin.x,origin.y,origin.z,direction.x,direction.y,direction.z,reach);
  const max = wall ? Math.max(0,wall.t - 1e-4) : reach;
  if (actorAt) {
    for(let d=0;d<max;d+=.025) {
      if(actorAt(origin.x+direction.x*d,origin.y+direction.y*d,origin.z+direction.z*d)) return d;
    }
  }
  return max;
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

import type { SkyHost, SkyWorldApi, Vec3 } from '../types';

export const FRONT_CONE = 35 * Math.PI / 180;
export const FRONT_WAIT = 1.2;
export const FRONT_WAIT_WALKER = 1.8;
export const FRONT_STEEP = 1;
export const FRONT_FAR = 24;

export const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

export function lookAngle(host: SkyHost): number {
  const f = host.player().aim;
  return Math.atan2(f.z, f.x);
}

export function offLook(host: SkyHost, at: Vec3): number {
  const e = host.player().eye;
  if (Math.hypot(at.x - e.x, at.z - e.z) < 0.5) return 0;
  return wrap(Math.atan2(at.z - e.z, at.x - e.x) - lookAngle(host));
}

export function lineClear(world: SkyWorldApi, eye: Vec3, to: Vec3, stop = 1.2): boolean {
  const dx = to.x - eye.x, dy = to.y - eye.y, dz = to.z - eye.z, d = Math.hypot(dx, dy, dz);
  for (let s = 0.5; s < d - stop; s += 0.25) {
    const u = s / d;
    if (world.solid(Math.floor(eye.x + dx * u), Math.floor(eye.y + dy * u), Math.floor(eye.z + dz * u))) return false;
  }
  return true;
}

export function inFront(host: SkyHost, body: { x: number; y: number; z: number; h: number }): boolean {
  const at = { x: body.x, y: body.y + body.h * 0.6, z: body.z }, e = host.player().eye;
  if (Math.abs(offLook(host, at)) > FRONT_CONE || Math.hypot(at.x - e.x, at.z - e.z) > FRONT_FAR) return false;
  if (Math.abs(at.y - e.y) > FRONT_STEEP * Math.max(1.5, Math.hypot(at.x - e.x, at.z - e.z))) return false;
  return lineClear(host.world(), e, at);
}

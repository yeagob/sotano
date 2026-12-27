import type { Body } from '../../physics/voxel-collide';
import type { Vec3 } from '../types';

export const WARD_GAP = 1.4;
export const WARD_ROUND = 1.3;

export interface WardShape { x: number; y: number; z: number; rx: number; ry: number }

type Box = Pick<Body, 'x' | 'y' | 'z' | 'hw' | 'h'>;

export function wardOf(b: Box): WardShape {
  return { x: b.x, y: b.y + b.h / 2, z: b.z, rx: b.hw * WARD_ROUND + WARD_GAP, ry: (b.h / 2) * WARD_ROUND + WARD_GAP * 0.6 };
}

export function inWard(b: Box, x: number, y: number, z: number, r = 0): boolean {
  const w = wardOf(b), dx = (x - w.x) / (w.rx + r), dy = (y - w.y) / (w.ry + r), dz = (z - w.z) / (w.rx + r);
  return dx * dx + dy * dy + dz * dz <= 1;
}

export function wardPoint(b: Box, from: Vec3): Vec3 {
  const w = wardOf(b);
  const dx = from.x - w.x, dy = from.y - w.y, dz = from.z - w.z;
  const k = Math.hypot(dx / w.rx, dy / w.ry, dz / w.rx);
  if (k < 1e-6) return { x: w.x, y: w.y, z: w.z + w.rx };
  return { x: w.x + dx / k, y: w.y + dy / k, z: w.z + dz / k };
}

export function wardCross(b: Box, a: Vec3, c: Vec3): number | null {
  const w = wardOf(b);
  const ox = (a.x - w.x) / w.rx, oy = (a.y - w.y) / w.ry, oz = (a.z - w.z) / w.rx;
  const dx = (c.x - a.x) / w.rx, dy = (c.y - a.y) / w.ry, dz = (c.z - a.z) / w.rx;
  const q = dx * dx + dy * dy + dz * dz, p = ox * dx + oy * dy + oz * dz, k = ox * ox + oy * oy + oz * oz - 1;
  if (k <= 0) return 0;
  if (q < 1e-12) return null;
  const s = p * p - q * k;
  if (s < 0) return null;
  const t = (-p - Math.sqrt(s)) / q;
  return t >= 0 && t <= 1 ? t : null;
}

export function bodyPoint(b: Box, from: Vec3): Vec3 {
  const cy = b.y + b.h / 2, dx = from.x - b.x, dy = from.y - cy, dz = from.z - b.z;
  const k = Math.max(Math.abs(dx) / b.hw, Math.abs(dy) / (b.h / 2), Math.abs(dz) / b.hw, 1);
  return { x: b.x + dx / k, y: cy + dy / k, z: b.z + dz / k };
}

export interface AimBox { x: number; y: number; z: number; hw: number; h: number }
export interface AimVec { x: number; y: number; z: number }
export interface AimPick { angle: number; distance: number; point: AimVec }

export const ASSIST_RANGE = 24;
export const ASSIST_CONE = 3.5 * Math.PI / 180;
export const ASSIST_SLOW = 0.5;
export const ASSIST_FREE_SPEED = [2, 5] as const;
const INSET = 0.3;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function aimAt(eye: AimVec, dir: AimVec, box: AimBox): AimPick | null {
  const cy = box.y + box.h / 2;
  const along = (box.x - eye.x) * dir.x + (cy - eye.y) * dir.y + (box.z - eye.z) * dir.z;
  if (along <= 0) return null;
  const nearest = (inset: number): AimVec => {
    const hw = Math.max(0, box.hw - inset), hh = Math.max(0, box.h / 2 - inset);
    return {
      x: clamp(eye.x + dir.x * along, box.x - hw, box.x + hw),
      y: clamp(eye.y + dir.y * along, cy - hh, cy + hh),
      z: clamp(eye.z + dir.z * along, box.z - hw, box.z + hw),
    };
  };
  const edge = nearest(0);
  const ex = edge.x - eye.x, ey = edge.y - eye.y, ez = edge.z - eye.z;
  const distance = Math.hypot(ex, ey, ez);
  if (distance < 1e-6 || distance > ASSIST_RANGE) return null;
  const cos = (ex * dir.x + ey * dir.y + ez * dir.z) / distance;
  const angle = cos > 1 - 1e-9 ? 0 : Math.acos(clamp(cos, -1, 1));
  return angle > ASSIST_CONE ? null : { angle, distance, point: nearest(INSET) };
}

export function pickAim(eye: AimVec, dir: AimVec, boxes: Iterable<AimBox>, clear: (to: AimVec) => boolean): AimPick | null {
  const picks: AimPick[] = [];
  for (const box of boxes) {
    const pick = aimAt(eye, dir, box);
    if (pick) picks.push(pick);
  }
  picks.sort((a, b) => a.angle - b.angle || a.distance - b.distance);
  return picks.find(p => clear(p.point)) ?? null;
}

export function lookEase(pick: AimPick | null, speed: number): number {
  if (!pick) return 1;
  const [from, to] = ASSIST_FREE_SPEED;
  const slow = 1 - clamp((speed - from) / (to - from), 0, 1);
  return 1 - ASSIST_SLOW * (1 - pick.angle / ASSIST_CONE) * slow;
}

export function assistedDirection(eye: AimVec, dir: AimVec, pick: AimPick | null): AimVec {
  if (!pick || pick.angle === 0) return dir;
  const x = pick.point.x - eye.x, y = pick.point.y - eye.y, z = pick.point.z - eye.z;
  const length = Math.hypot(x, y, z);
  return { x: x / length, y: y / length, z: z / length };
}

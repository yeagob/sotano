import { fx } from '../core/fx';
import { pal } from '../content/palette';
import type { Pickup } from '../entities/pickups';
import type { ItemDef } from '../items/types';
import { raycastVoxels } from '../physics/raycast';
import type { MoteSpec } from '../render/particles';

export const TIER_FOUR_QUALITY = 4;
export const TIER_FOUR_REACH = 12;
export const TIER_FOUR_VIEW = 0.72;

export const TIER_FOUR_STYLES = ['breath', 'roots', 'wonder'] as const;
export type TierFourStyle = typeof TIER_FOUR_STYLES[number];
export const TIER_FOUR_SECONDS: Readonly<Record<TierFourStyle, number>> = { breath: 2.4, roots: 3, wonder: 2.2 };

const STYLE_OF_BODY: Readonly<Record<string, TierFourStyle>> = { body: 'roots', will: 'roots', mind: 'breath', emotion: 'wonder', milagros: 'wonder' };

export function tierFourStyles(def: Pick<ItemDef, 'tags'>): readonly TierFourStyle[] {
  const own = new Set((def.tags ?? []).map(tag => STYLE_OF_BODY[tag]).filter(Boolean));
  return own.size ? [...own] : TIER_FOUR_STYLES;
}

interface Vec3 { x: number; y: number; z: number }
type Solid = (x: number, y: number, z: number) => boolean;
interface RootPoint extends Vec3 { at: number; tip: boolean }

export interface TierFourScene {
  pickups: readonly Pickup[];
  eye: Vec3;
  forward: Vec3;
  solid: Solid;
  reducedMotion: boolean;
  light: boolean;
  mote: (m: MoteSpec) => void;
  cue: (style: TierFourStyle) => void;
}

export function awaitsWelcome(p: Pickup): boolean {
  return p.type === 'item' && p.item?.quality === TIER_FOUR_QUALITY && !p.hailed && !p.taken && !p.flying && p.age >= 0.45;
}

export function inSight(eye: Vec3, forward: Vec3, p: Vec3, solid: Solid): boolean {
  const dx = p.x - eye.x, dy = p.y + 0.55 - eye.y, dz = p.z - eye.z, d = Math.hypot(dx, dy, dz);
  if (d > TIER_FOUR_REACH) return false;
  if (d < 0.01) return true;
  const ux = dx / d, uy = dy / d, uz = dz / d;
  if (ux * forward.x + uy * forward.y + uz * forward.z < TIER_FOUR_VIEW) return false;
  return !raycastVoxels(solid, eye.x, eye.y, eye.z, ux, uy, uz, d);
}

const ROOT_GROW = 1.2;
const ROOT_LENGTH = 2.5;
const FORK_LENGTH = 1;

function walkRoot(from: Vec3, heading: number, length: number, start: number, step: number, solid: Solid, out: RootPoint[]): Vec3[] {
  const trail: Vec3[] = [];
  let { x, y, z } = from, angle = heading;
  for (let d = 0; d < length; d += step) {
    angle += fx.spread(0.22);
    const nx = x + Math.cos(angle) * step, nz = z + Math.sin(angle) * step;
    if (solid(Math.floor(nx), Math.floor(y + 0.05), Math.floor(nz))) break;
    let ground = Math.floor(y + 0.05), drop = 0;
    while (drop < 4 && !solid(Math.floor(nx), ground - 1, Math.floor(nz))) { ground--; drop++; }
    if (drop === 4) break;
    const at = start + (d / ROOT_LENGTH) * ROOT_GROW;
    for (let h = y - step; h > ground; h -= step) out.push({ x: nx, y: h, z: nz, at, tip: false });
    x = nx; y = ground; z = nz;
    const point = { x, y, z };
    trail.push(point);
    out.push({ ...point, at, tip: d + step >= length });
  }
  return trail;
}

export function growRoots(p: Vec3, solid: Solid, light: boolean): RootPoint[] {
  const out: RootPoint[] = [], step = light ? 0.1 : 0.07, turn = fx.random() * Math.PI * 2;
  const base = { x: p.x, y: Math.floor(p.y + 0.05), z: p.z };
  for (let i = 0; i < 6; i++) {
    const heading = turn + (i / 6) * Math.PI * 2 + fx.spread(0.2);
    const trail = walkRoot(base, heading, ROOT_LENGTH * (0.8 + fx.random() * 0.2), 0, step, solid, out);
    const k = Math.floor(trail.length * 0.45), fork = trail[k];
    if (fork) walkRoot(fork, heading + (i % 2 ? 0.8 : -0.8), FORK_LENGTH, (k * step / ROOT_LENGTH) * ROOT_GROW, step, solid, out);
  }
  return out.sort((a, b) => a.at - b.at);
}

const smooth = (a: number, b: number, t: number) => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const swell = (up: number, top: number, down: number, end: number, t: number) => smooth(up, top, t) * (1 - smooth(down, end, t));

export class TierFourWelcome {
  private style: TierFourStyle = 'roots';
  hands = 0;
  fov = 0;
  private pickup: Pickup | null = null;
  private t = 0;
  private path: RootPoint[] = [];
  private grown = 0;
  private flow = 0;

  get active() { return this.pickup !== null; }

  stop() {
    if (this.pickup) this.pickup.pose = undefined;
    this.pickup = null;
    this.path = [];
    this.hands = this.fov = 0;
  }

  update(dt: number, s: TierFourScene) {
    if (!this.pickup) {
      const next = s.pickups.find(p => awaitsWelcome(p) && inSight(s.eye, s.forward, p, s.solid));
      if (!next) return;
      next.hailed = true;
      this.pickup = next;
      const styles = tierFourStyles(next.item!);
      this.style = styles[Math.floor(fx.random() * styles.length)];
      this.t = this.grown = this.flow = 0;
      this.path = this.style === 'roots' ? growRoots(next, s.solid, s.light) : [];
      s.cue(this.style);
    }
    const p = this.pickup, before = this.t;
    this.t += dt;
    if (p.taken || this.t >= TIER_FOUR_SECONDS[this.style]) { this.stop(); return; }
    this[this.style](p, before, dt, s);
  }

  private crossed(before: number, at: number) { return before < at && this.t >= at; }

  private due(rate: number, dt: number, s: TierFourScene) {
    this.flow += rate * dt * (s.light || s.reducedMotion ? 0.5 : 1);
    const n = Math.floor(this.flow);
    this.flow -= n;
    return n;
  }

  private breath(p: Pickup, before: number, dt: number, s: TierFourScene) {
    const t = this.t, y = p.y + 0.55, inhale = 0.8;
    if (t < inhale - 0.15) {
      for (let i = this.due(110, dt, s); i > 0; i--) {
        const a = fx.random() * Math.PI * 2, r = 1.5 + fx.random() * 1.1, life = inhale - t, h = fx.spread(0.8);
        s.mote({ x: p.x + Math.cos(a) * r, y: Math.max(p.y + 0.1, y + h), z: p.z + Math.sin(a) * r,
          vx: -Math.cos(a) * r / life, vy: -h / life, vz: -Math.sin(a) * r / life, life, size: 0.055, color: pal(i % 3 ? 'light.gold' : 'light.hot') });
      }
    }
    if (this.crossed(before, inhale)) {
      const n = s.light ? 36 : 64;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, v = s.reducedMotion ? 1 : 2.6;
        s.mote({ x: p.x + Math.cos(a) * 0.3, y, z: p.z + Math.sin(a) * 0.3, vx: Math.cos(a) * v, vy: 0, vz: Math.sin(a) * v, life: 1.1, size: 0.08, color: pal('light.core') });
        s.mote({ x: p.x + Math.cos(a) * 0.3, y, z: p.z + Math.sin(a) * 0.3, vx: Math.cos(a) * v * 0.62, vy: 0.25, vz: Math.sin(a) * v * 0.62, life: 1.3, size: 0.06, color: p.item!.color });
      }
    }
    if (t >= inhale && t < 1.8) {
      for (let i = this.due(70, dt, s); i > 0; i--) {
        const a = fx.random() * Math.PI * 2, r = 0.12 + fx.random() * 0.22;
        s.mote({ x: p.x + Math.cos(a) * r, y: p.y + 0.3, z: p.z + Math.sin(a) * r, vx: 0, vy: 1.6 + fx.random() * 1.2, vz: 0, life: 0.9, size: 0.055, color: pal(i % 2 ? 'light.hot' : 'light.core') });
      }
    }
    p.pose = { lift: 0.18 * swell(inhale, 1.1, 1.7, 2.4, t), glow: 1 - 0.55 * swell(0, 0.7, inhale, 0.9, t) + 1.3 * swell(inhale, 1, 1.3, 2.4, t), turn: 0 };
  }

  private spreadRoots(s: TierFourScene) {
    while (this.grown < this.path.length && this.path[this.grown].at <= this.t) {
      const r = this.path[this.grown++], life = 3.1 - this.t;
      s.mote({ x: r.x, y: r.y + 0.03, z: r.z, vx: 0, vy: 0, vz: 0, life, size: r.tip ? 0.12 : 0.085, color: pal(r.tip ? 'light.core' : this.grown % 4 ? 'light.gold' : 'light.hot') });
      if (this.grown % 6 === 0) s.mote({ x: r.x, y: r.y + 0.08, z: r.z, vx: 0, vy: 0.5, vz: 0, life: 0.6, size: 0.04, color: pal('light.core') });
    }
  }

  private roots(p: Pickup, before: number, dt: number, s: TierFourScene) {
    this.spreadRoots(s);
    const t = this.t, from = 1.1, to = 1.7;
    if (t >= from && t < to) {
      for (let i = this.due(100, dt, s); i > 0; i--) {
        const k = (t - from) / (to - from), side = i % 2 ? 0 : Math.PI, a = k * Math.PI * 2.5 + side, r = 0.42 * (1 - k * 0.55);
        s.mote({ x: p.x + Math.cos(a) * r, y: p.y + 0.05 + k * 1.35, z: p.z + Math.sin(a) * r, vx: 0, vy: 0, vz: 0, life: 3.1 - t, size: 0.07, color: pal('light.hot') });
      }
    }
    if (this.crossed(before, to)) {
      const n = s.light || s.reducedMotion ? 12 : 24;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        s.mote({ x: p.x, y: p.y + 1.4, z: p.z, vx: Math.cos(a) * 0.8, vy: 0.35 - (i % 2) * 0.5, vz: Math.sin(a) * 0.8, life: 1.2, size: 0.08, color: i % 2 ? p.item!.color : pal('light.core') });
      }
    }
    p.pose = { lift: 0.14 * swell(from, to, 2.3, 3, t), glow: 1 + 0.3 * smooth(0, 1.2, t) * (1 - smooth(2.2, 3, t)) + 0.9 * swell(to - 0.1, to + 0.15, to + 0.3, 3, t), turn: 0 };
  }

  private wonder(p: Pickup, before: number, _dt: number, s: TierFourScene) {
    const t = this.t, still = s.reducedMotion;
    if (this.crossed(before, 0.4)) {
      const n = s.light || still ? 30 : 60;
      for (let i = 0; i < n; i++) {
        const a = fx.random() * Math.PI * 2, v = 0.7 + fx.random() * 1.5;
        s.mote({ x: p.x, y: p.y + 0.7, z: p.z, vx: Math.cos(a) * v, vy: 4 + fx.random() * 2.4, vz: Math.sin(a) * v, life: 0.7 + fx.random() * 0.4, size: 0.1, calm: false, color: i % 3 === 0 ? pal('light.core') : i % 3 === 1 ? pal('light.gold') : p.item!.color });
      }
    }
    if (this.crossed(before, 0.95)) {
      const x = s.eye.x + s.forward.x * 0.9, y = s.eye.y - 0.35, z = s.eye.z + s.forward.z * 0.9;
      const n = s.light || still ? 10 : 18;
      for (let i = 0; i < n; i++) {
        const life = 0.45 + i * 0.03, sx = p.x + fx.spread(0.25), sy = p.y + 0.9 + fx.spread(0.25), sz = p.z + fx.spread(0.25);
        s.mote({ x: sx, y: sy, z: sz, vx: (x + fx.spread(0.3) - sx) / life, vy: (y - sy) / life, vz: (z + fx.spread(0.3) - sz) / life, life, size: 0.05, color: pal(i % 2 ? 'light.hot' : 'light.core') });
      }
    }
    this.hands = swell(0.3, 0.65, 1.6, 2.1, t);
    this.fov = still ? 0 : -5 * swell(0.1, 0.6, 1.4, 2.1, t);
    p.pose = {
      lift: still ? 0 : -0.14 * swell(0, 0.25, 0.3, 0.42, t) + 0.6 * swell(0.32, 0.7, 1.3, 1.9, t),
      glow: 1 - 0.4 * swell(0, 0.2, 0.3, 0.4, t) + 1.1 * swell(0.35, 0.6, 1.2, 2.1, t),
      turn: still ? 0 : Math.PI * 4 * smooth(0.35, 1.25, t),
    };
  }
}

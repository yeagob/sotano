import type { MessageKey } from '../i18n';
import type { RoomInfo } from '../world/floor';
import type { Pose } from './chakra-ceremony';

export const LAP_SECONDS = 30;
export const LAP_FADE = 0.4;
const LEAD = 3.4;
const JOIN = 1.4;
const SAMPLES = 60;
const SOFTEN = 24;
const EYE = 2.32;
const FLAME = 1.5;
const AIM = 0.55;
const EDGE = 0.08;
const STILL = LAP_SECONDS / 6;

const ROUTE = ['roots-hall', 'roots-step', 'roots-dig', 'roots-mend', 'roots-pit', 'roots-bridge', 'roots-seal', 'roots-crates', 'roots-spring', 'roots-gift', 'roots-hall', 'roots-door'];

export const LAP_STOPS: readonly { at: number; for: number; view: number; line: MessageKey }[] = [
  { at: 0, for: 4.6, view: 2, line: 'presence.vigil.lap.start' },
  { at: 6, for: 5, view: 8, line: 'presence.vigil.lap.walls' },
  { at: 16, for: 2.8, view: 17.3, line: 'presence.vigil.lap.crates' },
  { at: 19, for: 3.5, view: 20.2, line: 'presence.vigil.lap.spring' },
  { at: 22.7, for: 3.2, view: 24, line: 'presence.vigil.lap.sanctuary' },
  { at: 26, for: 3.8, view: 28, line: 'presence.vigil.lap.down' },
];

type Spot = readonly [number, number];
export interface LapCue { line?: MessageKey; hush?: true; fade?: 'out' | 'in'; done?: true }

const eased = (x: number) => x < EDGE ? x * x / (2 * EDGE * (1 - EDGE)) : x > 1 - EDGE ? 1 - (1 - x) ** 2 / (2 * EDGE * (1 - EDGE)) : (x - EDGE / 2) / (1 - EDGE);
const smooth = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

export function lapRoute(rooms: readonly Pick<RoomInfo, 'template' | 'x0' | 'z0'>[]): Spot[] | null {
  const out: Spot[] = [];
  for (const name of ROUTE) {
    const r = rooms.find(q => q.template.startsWith(name));
    if (!r) return null;
    out.push([r.x0 + 6.5, r.z0 + 3.5]);
  }
  return out;
}

function softened(route: readonly Spot[]): Spot[] {
  const all: Spot[] = [];
  for (let i = 0; i + 1 < route.length; i++) {
    for (let k = 0; k < SAMPLES; k++) all.push([mix(route[i][0], route[i + 1][0], k / SAMPLES), mix(route[i][1], route[i + 1][1], k / SAMPLES)]);
  }
  all.push(route[route.length - 1]);
  return all.map((_, i) => {
    let x = 0, z = 0;
    for (let k = -SOFTEN; k <= SOFTEN; k++) {
      const q = all[Math.max(0, Math.min(all.length - 1, i + k))];
      x += q[0]; z += q[1];
    }
    const n = SOFTEN * 2 + 1;
    return [x / n, z / n];
  });
}

export class VigilLap {
  private readonly path: Spot[];
  private readonly run: number[] = [0];
  private t = 0;
  private spoken = -1;
  private leaving = -1;
  private words = Infinity;
  private dark = false;

  constructor(route: readonly Spot[], private readonly floor: number, private readonly from: Pose, private readonly seat: Spot, private readonly still: boolean) {
    this.path = softened(route);
    for (let i = 1; i < this.path.length; i++) {
      this.run.push(this.run[i - 1] + Math.hypot(this.path[i][0] - this.path[i - 1][0], this.path[i][1] - this.path[i - 1][1]));
    }
  }

  get seconds(): number { return this.t; }

  stop(): boolean {
    if (this.leaving >= 0) return false;
    this.leaving = LAP_FADE;
    return true;
  }

  step(dt: number): LapCue[] {
    const cues: LapCue[] = [];
    if (this.leaving >= 0) {
      this.leaving -= dt;
      return this.leaving < 0 ? [{ done: true }] : cues;
    }
    this.t += dt;
    if (this.still) {
      const shown = Math.min(LAP_STOPS.length - 1, Math.floor(this.t / STILL));
      const left = (shown + 1) * STILL - this.t;
      if (shown !== this.spoken) {
        this.spoken = shown;
        this.dark = false;
        cues.push({ fade: 'in' }, { line: LAP_STOPS[shown].line });
        this.words = (shown + 1) * STILL - LAP_FADE;
      }
      if (left <= LAP_FADE && !this.dark && shown < LAP_STOPS.length - 1) { this.dark = true; cues.push({ fade: 'out' }); }
    } else {
      let next = this.spoken;
      while (next + 1 < LAP_STOPS.length && this.t >= LAP_STOPS[next + 1].at) next++;
      if (next !== this.spoken) {
        this.spoken = next;
        cues.push({ line: LAP_STOPS[next].line });
        this.words = LAP_STOPS[next].at + LAP_STOPS[next].for;
      }
    }
    if (this.t >= this.words) { this.words = Infinity; cues.push({ hush: true }); }
    if (this.t >= LAP_SECONDS - LAP_FADE && this.stop()) cues.push({ fade: 'out' });
    return cues;
  }

  private place(d: number): Spot {
    const end = this.run.length - 1, at = Math.max(0, Math.min(this.run[end], d));
    let lo = 1, hi = end;
    while (lo < hi) { const m = (lo + hi) >> 1; if (this.run[m] < at) lo = m + 1; else hi = m; }
    const k = (at - this.run[lo - 1]) / (this.run[lo] - this.run[lo - 1] || 1);
    return [mix(this.path[lo - 1][0], this.path[lo][0], k), mix(this.path[lo - 1][1], this.path[lo][1], k)];
  }

  private get clock(): number { return this.still ? LAP_STOPS[Math.max(0, this.spoken)].view : Math.min(LAP_SECONDS, this.t); }

  get flame(): { x: number; y: number; z: number; face: number } {
    const s = this.clock, d = eased(s / LAP_SECONDS) * (this.run[this.run.length - 1] - LEAD);
    const [ax, az] = this.place(d), [bx, bz] = this.place(d + LEAD), k = this.still ? 1 : smooth(s / JOIN);
    const lift = this.still ? 0 : 0.16 * Math.sin(this.t * 2.1);
    return {
      x: mix(this.seat[0], bx, k), y: this.floor + mix(0.4, FLAME, k) + lift * k, z: mix(this.seat[1], bz, k),
      face: Math.atan2(ax - bx, az - bz),
    };
  }

  get view(): Pose {
    const s = this.clock, d = eased(s / LAP_SECONDS) * (this.run[this.run.length - 1] - LEAD);
    const [x, z] = this.place(d), [tx, tz] = this.place(d + LEAD), flame = this.flame;
    const y = this.floor + EYE + (this.still ? 0 : 0.12 * Math.sin(s * 1.3));
    const yaw = Math.atan2(x - tx, z - tz), pitch = Math.atan2(flame.y + AIM - y, Math.hypot(tx - x, tz - z));
    if (this.still) return { x, y, z, yaw, pitch };
    const k = smooth(s / JOIN), from = this.from;
    return { x: mix(from.x, x, k), y: mix(from.y, y, k), z: mix(from.z, z, k), yaw: turn(from.yaw, yaw, k), pitch: mix(from.pitch, pitch, k) };
  }
}

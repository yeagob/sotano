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
const HOLE_HOVER = 0.5;
const SINK = 2.6;
const SINK_DEPTH = 1.8;
const FLYING = 0.6;

const ROUTE = ['roots-hall', 'roots-step', 'roots-dig', 'roots-mend', 'roots-pit', 'roots-bridge', 'roots-seal', 'roots-crates', 'roots-spring', 'roots-gift', 'roots-hall', 'roots-door'];

export interface LapStop { at: number; for: number; view: number; line: MessageKey }
export interface LapScript { seconds: number; travel: number; stops: readonly LapStop[]; back?: number; sink?: { from: number; to: number }; rest?: { from: number; to: number; loses: number } }

export const LAP_STOPS: readonly LapStop[] = [
  { at: 0, for: 4.6, view: 2, line: 'presence.vigil.lap.start' },
  { at: 6, for: 5, view: 8, line: 'presence.vigil.lap.walls' },
  { at: 16, for: 2.8, view: 17.3, line: 'presence.vigil.lap.crates' },
  { at: 19, for: 3.5, view: 20.2, line: 'presence.vigil.lap.spring' },
  { at: 22.7, for: 3.2, view: 24, line: 'presence.vigil.lap.sanctuary' },
  { at: 26, for: 3.8, view: 28, line: 'presence.vigil.lap.down' },
];
export const HOUSE_LAP: LapScript = { seconds: LAP_SECONDS, travel: LAP_SECONDS, stops: LAP_STOPS };

export const HOME_WALK: LapScript = {
  seconds: 45.6, travel: 35.8, back: 38.6, sink: { from: 37, to: 38.5 }, rest: { from: 1.5, to: 11, loses: 5.7 },
  stops: [
    { at: 0.4, for: 4.5, view: 0, line: 'presence.vigil.walk.home' },
    { at: 5.7, for: 6.3, view: 6.5, line: 'presence.vigil.walk.sit' },
    { at: 13, for: 3.2, view: 14, line: 'presence.vigil.walk.crates' },
    { at: 17, for: 4.7, view: 17, line: 'presence.vigil.walk.lap' },
    { at: 22.4, for: 3.4, view: 22, line: 'presence.vigil.walk.walls' },
    { at: 26.6, for: 6.4, view: 32, line: 'presence.vigil.walk.down' },
    { at: 33.8, for: 4.4, view: 36.9, line: 'presence.vigil.walk.hole' },
    { at: 39, for: 6, view: 45.6, line: 'presence.vigil.walk.practices' },
  ],
};

type Spot = readonly [number, number];
export interface LapCue { line?: MessageKey; hush?: true; fade?: 'out' | 'in'; done?: true }

const eased = (x: number) => x < EDGE ? x * x / (2 * EDGE * (1 - EDGE)) : x > 1 - EDGE ? 1 - (1 - x) ** 2 / (2 * EDGE * (1 - EDGE)) : (x - EDGE / 2) / (1 - EDGE);
const smooth = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

const WEST_ROUTE = [...ROUTE.slice(0, -1).reverse(), ROUTE[ROUTE.length - 1]];

export function lapRoute(rooms: readonly Pick<RoomInfo, 'template' | 'x0' | 'z0'>[], west = false): Spot[] | null {
  const out: Spot[] = [];
  for (const name of west ? WEST_ROUTE : ROUTE) {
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

  constructor(route: readonly Spot[], private readonly floor: number, private readonly from: Pose, private readonly seat: Spot, private readonly still: boolean, private readonly script: LapScript = HOUSE_LAP, private readonly to: Pose = from, private readonly seatY = 0.4) {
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
      const { stops, seconds, back } = this.script, each = seconds / stops.length;
      const until = (i: number) => i + 1 >= stops.length ? seconds : back === undefined ? (i + 1) * each : stops[i + 1].at;
      let shown = Math.max(0, this.spoken);
      while (shown + 1 < stops.length && this.t >= until(shown)) shown++;
      const left = until(shown) - this.t;
      if (shown !== this.spoken) {
        this.spoken = shown;
        this.dark = false;
        cues.push({ fade: 'in' }, { line: stops[shown].line });
        this.words = back === undefined ? until(shown) - LAP_FADE : stops[shown].at + stops[shown].for;
      }
      if (left <= LAP_FADE && !this.dark && shown < stops.length - 1) { this.dark = true; cues.push({ fade: 'out' }); }
    } else {
      const { stops } = this.script;
      let next = this.spoken;
      while (next + 1 < stops.length && this.t >= stops[next + 1].at) next++;
      if (next !== this.spoken) {
        this.spoken = next;
        cues.push({ line: stops[next].line });
        this.words = stops[next].at + stops[next].for;
      }
    }
    if (this.t >= this.words) { this.words = Infinity; cues.push({ hush: true }); }
    if (this.script.back !== undefined) return this.t >= this.script.seconds ? [...cues, { done: true }] : cues;
    if (this.t >= this.script.seconds - LAP_FADE && this.stop()) cues.push({ fade: 'out' });
    return cues;
  }

  private place(d: number): Spot {
    const end = this.run.length - 1, at = Math.max(0, Math.min(this.run[end], d));
    let lo = 1, hi = end;
    while (lo < hi) { const m = (lo + hi) >> 1; if (this.run[m] < at) lo = m + 1; else hi = m; }
    const k = (at - this.run[lo - 1]) / (this.run[lo] - this.run[lo - 1] || 1);
    return [mix(this.path[lo - 1][0], this.path[lo][0], k), mix(this.path[lo - 1][1], this.path[lo][1], k)];
  }

  private get clock(): number { return this.still ? this.script.stops[Math.max(0, this.spoken)].view : Math.min(this.script.seconds, this.t); }

  private get gone(): number {
    const { travel, rest } = this.script, s = Math.min(travel, this.clock);
    const moved = rest ? s - rest.loses * smooth((s - rest.from) / (rest.to - rest.from)) : s;
    return eased(moved / (travel - (rest?.loses ?? 0))) * (this.run[this.run.length - 1] - LEAD);
  }

  private get sunk(): number { return this.script.back === undefined ? 0 : smooth((this.clock - this.script.travel + SINK) / SINK); }

  private get returned(): number {
    const { back, seconds } = this.script;
    return back === undefined ? 0 : smooth((this.clock - back) / (seconds - back));
  }

  private get lost(): number {
    const { sink } = this.script;
    return sink ? smooth((this.clock - sink.from) / (sink.to - sink.from)) : 0;
  }

  get size(): number {
    return (this.still ? FLYING : mix(1, FLYING, smooth(this.clock / JOIN))) * (1 - this.lost);
  }

  get flame(): { x: number; y: number; z: number; face: number } {
    const out = this.flight;
    return { ...out, y: out.y - SINK_DEPTH * this.lost };
  }

  private get flight(): { x: number; y: number; z: number; face: number } {
    const s = this.clock, d = this.gone;
    const [ax, az] = this.place(d), [bx, bz] = this.place(d + LEAD), k = this.still ? 1 : smooth(s / JOIN);
    const lift = this.still ? 0 : 0.16 * Math.sin(this.t * 2.1);
    return {
      x: mix(this.seat[0], bx, k), y: this.floor + mix(mix(this.seatY, FLAME, k), HOLE_HOVER, this.sunk) + lift * k * (1 - this.sunk / 2), z: mix(this.seat[1], bz, k),
      face: Math.atan2(ax - bx, az - bz),
    };
  }

  get view(): Pose {
    const out = this.gaze, to = this.to, k = this.returned;
    if (!k) return out;
    return { x: mix(out.x, to.x, k), y: mix(out.y, to.y, k), z: mix(out.z, to.z, k), yaw: turn(out.yaw, to.yaw, k), pitch: mix(out.pitch, to.pitch, k) };
  }

  private get gaze(): Pose {
    const s = this.clock, d = this.gone;
    const [x, z] = this.place(d), [tx, tz] = this.place(d + LEAD), flame = this.flight;
    const y = this.floor + EYE + (this.still ? 0 : 0.12 * Math.sin(s * 1.3));
    const yaw = Math.atan2(x - tx, z - tz), pitch = Math.atan2(flame.y + AIM * (1 - this.sunk) - y, Math.hypot(tx - x, tz - z));
    if (this.still) return { x, y, z, yaw, pitch };
    const k = smooth(s / JOIN), from = this.from;
    return { x: mix(from.x, x, k), y: mix(from.y, y, k), z: mix(from.z, z, k), yaw: turn(from.yaw, yaw, k), pitch: mix(from.pitch, pitch, k) };
  }
}

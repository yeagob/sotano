import * as THREE from 'three';
import { VIGIL_SEAT, VIGIL_STUMP } from '../content/presences/vigil';
import type { MessageKey } from '../i18n';
import { VigilFlame } from '../render/vigil-flame';
import type { FloorResult } from '../world/floor';
import type { Pose } from './chakra-ceremony';
import { standingSpot } from './checkpoint';
import { CROWN_AGAIN, CROWN_FIRST, CrownWelcome } from './crown-welcome';
import { LAP_FADE, lapRoute, VigilLap } from './vigil-lap';

const WALK_EYE = 1.62;
const WALK_AIM = 0.95;
const WALK_HOME = 4;
export const CROWN_GREET = 4;

export interface VigilHost {
  readonly root: THREE.Object3D;
  solid(x: number, y: number, z: number): boolean;
  doors(shown: boolean): void;
  eye(): Pose;
  still(): boolean;
  fade(way: 'out' | 'in', seconds: number): void;
}

export interface WalkCues { say(line: MessageKey): void; hush(): void; done(): void }

interface Seat { x: number; y: number; z: number; face: number; raised: number }

export class VigilKeeper {
  private seat: Seat | null = null;
  private floor: FloorResult | null = null;
  private lap: VigilLap | CrownWelcome | null = null;
  private crown: readonly [number, number, number] | null = null;
  private cues: WalkCues | null = null;
  private flame: VigilFlame | null = null;
  private tollFlame: VigilFlame | null = null;
  tollShowing = false;

  constructor(private readonly host: VigilHost) {}

  reset() {
    this.endLap();
    this.endToll();
    this.seat = null;
    this.floor = null;
    this.crown = null;
  }

  perch(at: readonly [number, number, number], yaw: number) {
    this.seat = { x: at[0] - Math.sin(yaw) * CROWN_GREET, y: at[1], z: at[2] - Math.cos(yaw) * CROWN_GREET, face: yaw, raised: 0 };
    this.crown = at;
  }

  place(f: FloorResult) {
    const start = f.rooms.find(r => r.type === 'start');
    if (!start) return;
    const x = (start.hx ?? start.x0) + VIGIL_SEAT.x, z = (start.hz ?? start.z0) + VIGIL_SEAT.z;
    const spot = standingSpot((a, b, c) => this.host.solid(a, b, c), x, start.y0 + 1, z, 2);
    if (!spot) return;
    const own = Math.floor(spot.x) === Math.floor(x) && Math.floor(spot.z) === Math.floor(z);
    const raised = own ? VIGIL_STUMP : 0, sx = own ? x : spot.x, sz = own ? z : spot.z;
    this.seat = { x: sx, y: spot.y + raised, z: sz, face: Math.atan2(f.spawn[0] - sx, f.spawn[2] - sz), raised };
    this.floor = f;
  }

  get walking(): boolean { return this.lap !== null; }
  get view(): Pose | null { return this.lap?.view ?? null; }

  where(): { x: number; y: number; z: number } | null { return this.seat; }

  get greeting(): Pose | null {
    const s = this.seat, at = this.crown ?? this.floor?.spawn;
    if (!s || !at) return null;
    const [x, floor, z] = at, y = floor + WALK_EYE;
    return { x, y, z, yaw: Math.atan2(x - s.x, z - s.z), pitch: Math.atan2(s.y + WALK_AIM - y, Math.hypot(s.x - x, s.z - z)) };
  }

  dawn(dt: number, size: number) {
    if (!this.seat || this.lap) return;
    this.flame ??= new VigilFlame(this.host.root);
    this.flame.update(dt, this.seat, size);
  }

  guide(cues: WalkCues, known = false): boolean {
    const from = this.greeting, s = this.seat, route = this.crown ? [] : this.floor && lapRoute(this.floor.rooms);
    if (!from || !s || !route || this.lap) return false;
    const eye = this.host.eye();
    const to = Math.hypot(eye.x - from.x, eye.y - from.y, eye.z - from.z) <= WALK_HOME ? eye : from;
    this.cues = cues;
    const hole = this.floor?.hole;
    const thresholdOpen = !hole || !this.host.solid(hole.x + 1, hole.yTop, hole.z + 1);
    this.lap = this.crown ? new CrownWelcome(known ? CROWN_AGAIN : CROWN_FIRST, from, to, s, this.host.still()) : new VigilLap(route, s.y - s.raised, from, [s.x, s.z], this.host.still(), to, s.raised, thresholdOpen);
    this.flame ??= new VigilFlame(this.host.root);
    this.host.doors(false);
    return true;
  }

  step(dt: number) {
    const lap = this.lap, cues = this.cues;
    if (!lap || !cues) return;
    for (const cue of lap.step(dt)) {
      if (cue.line) cues.say(cue.line);
      if (cue.hush) cues.hush();
      if (cue.fade) this.host.fade(cue.fade, LAP_FADE);
      if (cue.done) {
        this.endLap();
        cues.done();
        return;
      }
    }
    this.flame?.update(dt, lap.flame, lap.size);
  }

  appearForToll() {
    this.endToll();
    this.tollShowing = true;
    const eye = this.host.eye(), y = Math.floor(eye.y - WALK_EYE + 0.1);
    for (const turn of [0, -0.5, 0.5, -1, 1]) {
      const yaw = eye.yaw + turn, x = eye.x - Math.sin(yaw) * 2.7, z = eye.z - Math.cos(yaw) * 2.7;
      const cx = Math.floor(x), cz = Math.floor(z);
      if (this.host.solid(cx, y, cz) || this.host.solid(cx, y + 1, cz)) continue;
      this.tollFlame = new VigilFlame(this.host.root);
      this.tollFlame.update(0, { x, y, z, face: Math.atan2(eye.x - x, eye.z - z) });
      return;
    }
  }

  endToll() {
    this.tollFlame?.dispose();
    this.tollFlame = null;
    this.tollShowing = false;
  }

  endLap() {
    if (!this.lap && !this.flame) return;
    this.lap = null;
    this.cues = null;
    this.flame?.dispose();
    this.flame = null;
    this.host.doors(true);
  }
}

import * as THREE from 'three';
import vigil, { VIGIL, VIGIL_NAME, VIGIL_REACH, VIGIL_SEAT, VIGIL_STUMP, VIGIL_WELCOME, vigilArrival, type VigilArrival, type VigilRecord } from '../content/presences/vigil';
import type { Enemy, EnemyDef } from '../enemies/types';
import type { MessageKey } from '../i18n';
import { VigilFlame } from '../render/vigil-flame';
import type { FloorResult } from '../world/floor';
import type { Pose } from './chakra-ceremony';
import { standingSpot } from './checkpoint';
import { HOME_WALK, HOUSE_LAP, LAP_FADE, LAP_SECONDS, lapRoute, VigilLap, type LapScript } from './vigil-lap';

const WELCOME_WAIT = 1.2;
const LINE_WAIT = 1.5;
const LAP_GRACE = 0.6;
const WALK_EYE = 1.62;
const WALK_AIM = 0.95;
const WALK_HOME = 4;

export interface VigilHost {
  readonly root: THREE.Object3D;
  solid(x: number, y: number, z: number): boolean;
  spawn(def: EnemyDef, x: number, y: number, z: number, tags: Set<string>): Enemy;
  parts(e: Enemy): readonly THREE.Object3D[];
  figure(e: Enemy): THREE.Object3D | undefined;
  settle(e: Enemy): void;
  doors(shown: boolean): void;
  record(): VigilRecord | undefined;
  keep(record: VigilRecord): void;
  run(): string;
  eye(): Pose;
  still(): boolean;
  hold(): void;
  free(): void;
  card(name: MessageKey, line: MessageKey, read: () => void): void;
  closeCard(): void;
  ask(name: MessageKey): void;
  say(line: MessageKey, name?: MessageKey, seconds?: number): void;
  hush(): void;
  quiet(): boolean;
  fade(way: 'out' | 'in', seconds: number): void;
  onLap(on: boolean): void;
}

export interface WalkCues { say(line: MessageKey): void; hush(): void; done(): void }

export class VigilKeeper {
  private being: Enemy | null = null;
  private floor: FloorResult | null = null;
  private arrival: VigilArrival | null = null;
  private wait = 0;
  private fades = 0;
  private offered = false;
  private hushed = false;
  private page = -1;
  private lap: VigilLap | null = null;
  private cues: WalkCues | null = null;
  private flame: VigilFlame | null = null;
  private whole = false;
  private raised = 0;
  private below = false;
  asking = false;

  constructor(private readonly host: VigilHost) {}

  reset() {
    this.endLap();
    this.being = null;
    this.floor = null;
    this.arrival = null;
    this.wait = 0;
    this.offered = this.hushed = this.asking = false;
    this.page = -1;
    this.below = false;
  }

  place(f: FloorResult) {
    const start = f.rooms.find(r => r.type === 'start');
    if (!start) return;
    const x = (start.hx ?? start.x0) + VIGIL_SEAT.x, z = (start.hz ?? start.z0) + VIGIL_SEAT.z;
    const spot = standingSpot((a, b, c) => this.host.solid(a, b, c), x, start.y0 + 1, z, 2);
    if (!spot) return;
    const own = Math.floor(spot.x) === Math.floor(x) && Math.floor(spot.z) === Math.floor(z);
    const e = this.host.spawn(vigil, own ? x : spot.x, spot.y + (own ? VIGIL_STUMP : 0), own ? z : spot.z, new Set([VIGIL]));
    this.raised = own ? VIGIL_STUMP : 0;
    e.face = Math.atan2(f.spawn[0] - e.body.x, f.spawn[2] - e.body.z);
    this.being = e;
    this.floor = f;
  }

  arrive(now: { awoke: boolean; awake: boolean; shadow: boolean; faded: boolean }) {
    if (now.faded) this.fades++;
    this.arrival = vigilArrival(this.host.record(), { ...now, fades: this.fades });
  }

  get talking(): boolean { return this.page >= 0; }
  get walking(): boolean { return this.lap !== null; }
  get view(): Pose | null { return this.lap?.view ?? null; }

  update(dt: number, player: { x: number; y: number; z: number }, calm: boolean) {
    if (this.below) this.showSelf(true);
    const e = this.being;
    if (!e?.alive || !this.floor || this.lap || this.talking || this.asking) return;
    const start = this.floor.rooms.find(r => r.type === 'start')!;
    const home = player.x >= start.x0 && player.x <= start.x0 + start.w && player.z >= start.z0 && player.z <= start.z0 + start.d && Math.abs(player.y - e.body.y) < 3;
    if (!calm) return;
    if (this.arrival) {
      if (!home) { if (this.arrival.kind === 'line') this.arrival = null; return; }
      this.wait += dt;
      if (this.arrival.kind === 'welcome') { if (this.wait >= WELCOME_WAIT) this.welcome(); return; }
      if (this.wait < LINE_WAIT || !this.host.quiet()) return;
      const { line, said } = this.arrival;
      this.arrival = null;
      if (line) this.host.say(line, VIGIL_NAME);
      const record = this.host.record();
      if (said && record) this.host.keep({ ...record, [said]: true });
      return;
    }
    if (!this.offered && Math.hypot(player.x - e.body.x, player.z - e.body.z) <= VIGIL_REACH && Math.abs(player.y - e.body.y) <= 2) this.offer();
  }

  hear(positive: boolean, distance: number, near: boolean, calm: boolean) {
    const e = this.being;
    if (!e?.alive) return;
    if (!positive) {
      if (!near) return;
      e.tags.add('silent');
      if (!this.hushed) { this.hushed = true; this.host.say('presence.vigil.hushed', VIGIL_NAME); }
      return;
    }
    e.tags.delete('silent');
    if (distance <= VIGIL_REACH && calm && !this.arrival) this.offer();
  }

  where(): { x: number; y: number; z: number } | null { return this.being?.alive ? this.being.body : null; }

  leaveWords() {
    if (!this.talking) return;
    this.host.closeCard();
    this.endWords();
  }

  answer(accept: boolean) {
    this.asking = false;
    if (accept) this.beginLap(HOUSE_LAP);
  }

  get greeting(): Pose | null {
    const e = this.being;
    if (!e || !this.floor) return null;
    const [x, floor, z] = this.floor.spawn, y = floor + WALK_EYE;
    return { x, y, z, yaw: Math.atan2(x - e.body.x, z - e.body.z), pitch: Math.atan2(e.body.y + WALK_AIM - y, Math.hypot(e.body.x - x, e.body.z - z)) };
  }

  dawn(dt: number, size: number) {
    const e = this.being;
    if (!e || this.lap) return;
    this.whole = true;
    this.flame ??= new VigilFlame(this.host.root, true);
    this.showFlame(false);
    this.flame.update(dt, { x: e.body.x, y: e.body.y, z: e.body.z, face: e.face ?? 0 }, size);
  }

  guide(cues: WalkCues): boolean {
    const from = this.greeting;
    if (!from || this.lap) return false;
    const eye = this.host.eye();
    this.cues = cues;
    this.beginLap(HOME_WALK, from, Math.hypot(eye.x - from.x, eye.y - from.y, eye.z - from.z) <= WALK_HOME ? eye : from);
    if (!this.lap) this.cues = null;
    return this.walking;
  }

  step(dt: number, press: boolean) {
    const lap = this.lap;
    if (!lap) return;
    if (press && lap.seconds > LAP_GRACE && lap.stop()) this.host.fade('out', LAP_FADE);
    for (const cue of lap.step(dt)) {
      if (cue.line) { if (this.cues) this.cues.say(cue.line); else this.host.say(cue.line, undefined, LAP_SECONDS); }
      if (cue.hush) (this.cues ?? this.host).hush();
      if (cue.fade) this.host.fade(cue.fade, LAP_FADE);
      if (cue.done) {
        const cues = this.cues;
        this.endLap();
        if (cues) { this.showSelf(false); cues.done(); } else this.host.fade('in', LAP_FADE);
        return;
      }
    }
    this.flame?.update(dt, lap.flame, this.whole ? lap.size : 1);
  }

  endLap() {
    if (!this.lap && !this.whole) return;
    this.lap = null;
    this.flame?.dispose();
    this.flame = null;
    this.showFlame(true);
    if (this.whole) {
      this.whole = false;
      this.cues = null;
      if (this.being) this.host.settle(this.being);
      this.host.doors(true);
      return;
    }
    if (this.cues) { this.cues = null; return; }
    this.host.hush();
    this.host.onLap(false);
  }

  private welcome() {
    this.arrival = null;
    this.page = 0;
    this.host.hold();
    this.read();
  }

  private read() {
    const line = VIGIL_WELCOME[this.page];
    if (!line) { this.endWords(); return; }
    this.host.card(VIGIL_NAME, line, () => { this.page++; this.read(); });
  }

  private endWords() {
    this.page = -1;
    this.host.keep({ run: this.host.run() });
    this.host.free();
  }

  private offer() {
    const met = this.host.record();
    if (!met || met.run === this.host.run() || !this.floor || !lapRoute(this.floor.rooms) || this.being?.tags.has('silent')) return;
    this.offered = this.asking = true;
    this.host.ask(VIGIL_NAME);
  }

  private beginLap(script: LapScript, from = this.host.eye(), to = from) {
    const e = this.being, route = this.floor && lapRoute(this.floor.rooms, script === HOME_WALK);
    if (!e || !route) return;
    this.lap = new VigilLap(route, e.body.y - this.raised, from, [e.body.x, e.body.z], this.host.still(), script, to, this.raised + (this.whole ? 0 : 0.4));
    this.flame ??= new VigilFlame(this.host.root);
    this.showFlame(false);
    if (this.whole) this.host.doors(false);
    if (!this.cues) this.host.onLap(true);
  }

  private showSelf(on: boolean) {
    this.below = !on;
    const figure = this.being && this.host.figure(this.being);
    if (figure) figure.visible = on;
  }

  private showFlame(on: boolean) {
    if (!this.being) return;
    const figure = this.host.figure(this.being);
    if (this.whole) { if (figure) figure.visible = on; return; }
    for (const m of this.host.parts(this.being)) m.visible = on;
  }
}

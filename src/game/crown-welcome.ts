import type { MessageKey } from '../i18n';
import type { Pose } from './chakra-ceremony';
import type { LapCue, LapStop } from './vigil-lap';

export interface CrownScript { seconds: number; rise: { from: number; to: number }; stops: readonly Omit<LapStop, 'view'>[] }

export const CROWN_FIRST: CrownScript = {
  seconds: 24, rise: { from: 20.4, to: 22.4 },
  stops: [
    { at: 0.4, for: 4.6, line: 'presence.vigil.walk.crownReal' },
    { at: 5.8, for: 5.6, line: 'presence.vigil.walk.crownEgo' },
    { at: 12.2, for: 2.9, line: 'presence.vigil.walk.crownTree' },
    { at: 15.9, for: 4.5, line: 'presence.vigil.walk.crownHere' },
  ],
};

export const CROWN_AGAIN: CrownScript = {
  seconds: 16.8, rise: { from: 13.2, to: 15.2 },
  stops: [
    { at: 0.4, for: 2.7, line: 'presence.vigil.walk.crownHello' },
    { at: 3.9, for: 5.6, line: 'presence.vigil.walk.crownEgo' },
    { at: 10.3, for: 2.9, line: 'presence.vigil.walk.crownTree' },
  ],
};

export const EGO_RESOLVED_ACHIEVEMENT = 'ego.only-love-is-real';
export const CROWN_WHERE: MessageKey = 'presence.vigil.walk.crownWhere';
export const CROWN_SWING = 0.9;
const LIFT = 9;
const LOOK = 0.75;
const AIM = 0.95;

const smooth = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export class CrownWelcome {
  private t = 0;
  private spoken = -1;
  private words = Infinity;

  constructor(private readonly script: CrownScript, private readonly from: Pose, private readonly to: Pose, private readonly seat: { x: number; y: number; z: number }, private readonly still: boolean) {}

  step(dt: number): LapCue[] {
    const cues: LapCue[] = [], { stops, seconds } = this.script;
    this.t += dt;
    let next = this.spoken;
    while (next + 1 < stops.length && this.t >= stops[next + 1]!.at) next++;
    if (next !== this.spoken) {
      this.spoken = next;
      cues.push({ line: stops[next]!.line });
      this.words = stops[next]!.at + stops[next]!.for;
    }
    if (this.t >= this.words) { this.words = Infinity; cues.push({ hush: true }); }
    if (this.t >= seconds) cues.push({ done: true });
    return cues;
  }

  private get risen(): number {
    const { from, to } = this.script.rise;
    return smooth((this.t - from) / (to - from));
  }

  private get returned(): number {
    const { seconds, rise } = this.script;
    return smooth((this.t - rise.to) / (seconds - rise.to));
  }

  get size(): number { return 1 - this.risen; }

  get flame(): { x: number; y: number; z: number; face: number } {
    const eye = this.view, { x, y, z } = this.seat;
    return { x, y: y + (this.still ? 0 : LIFT * this.risen ** 2), z, face: Math.atan2(eye.x - x, eye.z - z) };
  }

  get view(): Pose {
    const { from, to, seat, still } = this, back = this.returned;
    const turn = still ? 0 : CROWN_SWING * Math.sin(2 * Math.PI * smooth(this.t / this.script.rise.from));
    const dx = from.x - seat.x, dz = from.z - seat.z, cos = Math.cos(turn), sin = Math.sin(turn);
    const x = seat.x + dx * cos + dz * sin, z = seat.z + dz * cos - dx * sin, far = Math.hypot(dx, dz);
    const up = still ? from.pitch : Math.atan2(seat.y + AIM + LIFT * this.risen ** 2 - from.y, far);
    return {
      x: mix(x, to.x, back), y: mix(from.y, to.y, back), z: mix(z, to.z, back),
      yaw: from.yaw + turn + Math.atan2(Math.sin(to.yaw - from.yaw), Math.cos(to.yaw - from.yaw)) * back,
      pitch: mix(mix(from.pitch, up, LOOK), to.pitch, back),
    };
  }
}

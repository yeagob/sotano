import type { Rig } from '../../render/rig';

export class Beat {
  since = 99;
  stage = 0;
  held = 0;
  entered = false;
  state = '';
  pulse = 0;
  last = 0;
  at = 0;
  pace = 0;
  pushed = 0;

  read(r: Rig) {
    this.entered = false;
    if (!r.dt) return this;
    const fired = r.state === 'move' && this.pulse >= 0.44 && r.pulse < 0.05;
    this.since += r.dt;
    if (fired) { this.since = 0; this.stage = r.stage; }
    this.entered = this.state !== '' && r.state !== this.state;
    this.held = r.state === this.state ? this.held + r.dt : 0;
    this.state = r.state;
    this.last = this.pulse;
    this.pulse = r.pulse;
    return this;
  }

  struck(r: Rig) {
    return r.dt > 0 && (this.last > 0.8 && r.pulse < 0.15 || this.entered && r.state === 'recover');
  }

  passed(r: Rig, time: number) { return r.dt > 0 && this.since >= time && this.since - r.dt < time; }

  ease(r: Rig, to: number, rate: number) {
    this.at += (to - this.at) * (1 - Math.exp(-rate * r.dt));
    return this.at;
  }

  spring(r: Rig, to: number, stiff: number, damp: number, limit: number) {
    const dt = Math.min(r.dt, 1 / 30);
    this.pace += ((to - this.at) * stiff - this.pace * damp) * dt;
    this.at = Math.max(-limit, Math.min(limit, this.at + this.pace * dt));
    return this.at;
  }
}

const beats = new WeakMap<Rig, Beat>();

export function beat(r: Rig) {
  let b = beats.get(r);
  if (!b) beats.set(r, b = new Beat());
  return b.read(r);
}

export const ramp = (t: number, from: number, to: number) => {
  const k = Math.max(0, Math.min(1, (t - from) / (to - from)));
  return k * k * (3 - 2 * k);
};

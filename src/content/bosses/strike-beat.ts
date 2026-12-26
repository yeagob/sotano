import type { Rig } from '../../render/rig';

interface Beat {
  state: string;
  held: number;
  since: number;
  count: number;
  wind: number;
  last: number;
}

const beats = new WeakMap<Rig, Beat>();

export function strikeBeat(r: Rig): Readonly<Beat> {
  let b = beats.get(r);
  if (!b) beats.set(r, b = { state: r.state, held: 9, since: 9, count: 0, wind: 0, last: 0 });
  const entered = r.state !== b.state;
  const launched = entered && (r.state === 'act' || r.state === 'run');
  const released = r.state === 'act' ? b.last > 0.82 && b.last - r.pulse > 0.3
    : r.state === 'move' && b.last > 0.42 && b.last < 0.6 && r.pulse < 0.08;
  b.held = entered ? 0 : b.held + r.dt;
  b.since += r.dt;
  if (launched) b.count = 0;
  if (launched || released) { b.since = 0; b.count++; b.wind = 0; }
  b.wind = Math.max(r.pulse, b.wind - r.dt * 5);
  b.state = r.state;
  b.last = r.pulse;
  return b;
}

export const blow = (since: number, hold = 0.14, back = 0.4) =>
  since < 0.05 ? since / 0.05 : since < 0.05 + hold ? 1 : Math.max(0, 1 - (since - 0.05 - hold) / back) ** 2;

const tells = new WeakMap<Rig, { last: number; since: number; wind: number }>();

export function tellBeat(r: Rig): Readonly<{ since: number; wind: number }> {
  let b = tells.get(r);
  if (!b) tells.set(r, b = { last: 0, since: 9, wind: 0 });
  b.since += r.dt;
  if (b.last > 0.7 && r.pulse < 0.3) { b.since = 0; b.wind = 0; }
  b.wind = Math.max(r.pulse, b.wind - r.dt * 5);
  b.last = r.pulse;
  return b;
}

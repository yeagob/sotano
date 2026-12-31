import type { Timing } from './frame-sampler';
import { NO_ADORNMENTS, type AdornmentLoad } from './adornments';
import { particleRung, remainingCosmetics } from './particle-budget';

export const scales = [1, 0.9, 0.8, 0.75] as const;
export function ratioFor(dpr: number, short: number, level: number) {
  const base = Number.isFinite(dpr) && dpr > 0 ? Math.min(2, dpr) : 1;
  return Math.min(base, Math.max(0.75, 360 / short, base * scales[level]));
}

export type Exterior = 'indoor' | 'sky' | 'wind' | 'coarse' | 'coarseWind';

function detail(level: number, exterior: Exterior) {
  const sky = (exterior === 'sky' || exterior === 'wind') && level === 0;
  const wind = exterior === 'wind' || exterior === 'coarseWind';
  const strokes = !wind ? 0 : level === 3 ? 6 : level === 2 || exterior === 'coarseWind' ? 12 : 24;
  return strokes + Number(sky);
}

function comparable(a: Timing, b: Timing) {
  return (['objects', 'draws', 'triangles'] as const).every(k => Math.abs(a[k] - b[k]) <= 0.2 * Math.max(1, b[k]));
}

type Axis = 'pixels' | 'decor';
type Trial = { axis: Axis; was: number; level: number; start: number; kind: 'entry' | 'down' | 'up'; before?: Timing };

function pair(a: Timing, b: Timing): Timing {
  const mean = (k: keyof Timing) => (a[k] + b[k]) / 2;
  return { count: a.count + b.count, ms: a.ms + b.ms, fps: mean('fps'), median: mean('median'),
    p90: mean('p90'), p95: mean('p95'), worst: Math.max(a.worst, b.worst), missed: mean('missed'),
    severe: mean('severe'), work: mean('work'), submit: mean('submit'), visual: mean('visual'), objects: mean('objects'),
    draws: mean('draws'), triangles: mean('triangles') };
}

function improves(after: Timing, before: Timing) {
  return (after.median <= 0.92 * before.median || after.missed <= before.missed - 0.1)
    && after.p95 <= 1.05 * before.p95;
}

export class QualityPolicy {
  pixels = 0;
  decor = 0;
  auto = true;
  ceiling = 0;
  target = 60;
  reason = 'initial';
  cosmeticFloor = 0;
  private adorned = NO_ADORNMENTS;
  private plainTriangles = 0;
  private exterior: Exterior = 'indoor';
  private particleDemand = 0;
  private protectedParticles = 0;
  private particleCapacity = 0;
  private reference = 0;
  private priorPhaseRate = 0;
  private phaseRate = 0;
  private stable = 0;
  private bad = 0;
  private severe = 0;
  private good = 0;
  private elapsed = 0;
  private next = 0;
  private readonly writes: number[] = [];
  private locks = { pixels: 0, decor: 0 };
  private upAfter = 0;
  private last?: Timing;
  private trial?: Trial;
  private intro?: Axis;
  private introCount = 0;
  private entered = false;
  private probed = false;
  private maxPixel = 3;
  private failures = 0;
  private freeze = 0;

  constructor(private readonly allowPixels = true, private readonly allowDecor = true) {}

  get budget() { return 1000 / this.target; }
  get testing() { return !!this.trial; }
  get changes() { return this.writes.length; }

  configure(auto: boolean, profile: number) {
    this.interrupt();
    this.auto = auto;
    this.pixels = this.decor = this.ceiling = profile;
    this.entered = true;
    this.reason = 'manual';
    this.next = this.elapsed;
    this.failures = this.freeze = this.upAfter = 0;
    this.locks.pixels = this.locks.decor = 0;
  }

  viewport(dpr: number, short: number) {
    this.interrupt(true);
    this.probed = false;
    this.maxPixel = 0;
    for (let i = 1; i <= 3; i++) {
      if (Math.floor(short * ratioFor(dpr, short, i)) !== Math.floor(short * ratioFor(dpr, short, i - 1))) this.maxPixel = i;
    }
    this.pixels = Math.max(this.ceiling, Math.min(this.pixels, this.maxPixel));
    this.failures = this.freeze = 0;
    this.locks.pixels = this.locks.decor = 0;
  }

  private clear() {
    this.good = this.bad = this.severe = 0;
    this.last = undefined;
  }

  interrupt(relearn = false) {
    if (this.trial) this.rollback('interrupted');
    this.clear();
    this.stable = 0;
    if (this.phaseRate) this.priorPhaseRate = this.phaseRate;
    this.phaseRate = 0;
    if (this.entered || this.introCount < 2) this.introCount = 0;
    if (relearn) {
      this.reference = this.priorPhaseRate = 0;
      this.target = 60;
      this.intro = undefined;
      this.introCount = 0;
    }
  }

  cosmeticPressure(demand: number, protectedCount: number, capacity: number) {
    this.particleDemand = demand;
    this.protectedParticles = protectedCount;
    this.particleCapacity = capacity;
  }

  adornmentPressure(load: AdornmentLoad, plainTriangles: number) {
    this.adorned = load;
    this.plainTriangles = plainTriangles;
  }

  private relief(from: number, to: number) {
    const { triangles } = this.adorned;
    return (triangles[from]! - triangles[to]!) / Math.max(1, this.plainTriangles + triangles[from]!);
  }

  private adornmentsDiffer(from: number, to: number) {
    const { triangles, draws } = this.adorned;
    if (to < from) return triangles[to]! > triangles[from]! || draws[to]! > draws[from]!;
    return this.relief(from, to) >= 0.05 || draws[from]! - draws[to]! >= 4;
  }

  private cosmeticAt(level: number) {
    return Math.min(this.particleDemand, remainingCosmetics(particleRung(Math.max(level, this.cosmeticFloor)), this.particleCapacity, this.protectedParticles));
  }

  private step(axis: Axis, direction: 1 | -1) {
    const current = this[axis];
    if (axis === 'pixels' ? !this.allowPixels : !this.allowDecor) return current;
    const limit = axis === 'pixels' ? this.maxPixel : 3;
    for (let i = current + direction; i >= this.ceiling && i <= limit; i += direction) {
      if (axis === 'pixels' || detail(i, this.exterior) !== detail(current, this.exterior)
        || this.cosmeticAt(i) !== this.cosmeticAt(current) || this.adornmentsDiffer(current, i)) return i;
    }
    return current;
  }

  environment(exterior: Exterior) {
    if (this.exterior === exterior) return;
    if (this.trial) this.rollback('workload changed');
    this.clear();
    this.exterior = exterior;
  }

  enter() {
    if (this.entered) return;
    this.entered = true;
    this.clear();
    if (!this.auto || this.introCount < 2 || !this.intro || this.writes.length > 3) return;
    const axis = this.intro;
    const level = this.step(axis, 1);
    if (level === this[axis]) return;
    this.trial = { kind: 'entry', level, start: this.elapsed, axis, was: this[axis] };
    this.write(axis, level, 'entry');
  }

  private write(axis: Axis, level: number, reason: string) {
    if (this[axis] !== level) {
      this[axis] = level;
      this.writes.push(this.elapsed);
      this.next = this.elapsed + 5000;
    }
    this.reason = reason;
    this.clear();
  }

  private settleProbe(rate = 0) {
    if (!this.probed || !this.reference || this.reference >= 55 || this.target !== 60) return;
    this.reference = Math.min(60, Math.max(this.reference, rate));
    this.target = Math.max(30, this.reference);
  }

  private rollback(reason: string) {
    this.settleProbe();
    const t = this.trial!;
    this.trial = undefined;
    if (t.kind === 'up') this.upAfter = this.elapsed + 60000;
    else {
      this.locks[t.axis] = this.elapsed + 60000;
      if (++this.failures >= 2) this.freeze = this.elapsed + 60000;
    }
    this.write(t.axis, t.was, reason);
  }

  private classify(w: Timing): Axis | undefined {
    const b = this.budget;
    if (w.work - w.submit - w.visual >= 0.8 * b) return;
    const lighter = this.step('decor', 1);
    const decorAvailable = lighter !== this.decor && this.elapsed >= this.locks.decor;
    if (decorAvailable && (w.visual >= 0.25 * b || this.relief(this.decor, lighter) >= 0.1)) return 'decor';
    if (this.allowPixels && this.pixels < this.maxPixel && this.elapsed >= this.locks.pixels) return 'pixels';
    if (decorAvailable) return 'decor';
    return;
  }

  private learn(w: Timing, conflict: boolean) {
    const rate = w.count >= 20 && w.p90 <= w.median * 1.12 ? w.fps : 0;
    if (rate && Math.abs(this.stable - rate) < 0.05 * rate && rate >= this.reference * 0.98) {
      this.phaseRate = rate;
      this.reference = Math.min(60, Math.max(this.reference, rate));
      const corroborated = Math.abs(this.priorPhaseRate - rate) < 0.05 * rate || Math.abs(rate - 30) <= 0.6;
      if (rate >= 55 || (!conflict && corroborated) || this.probed) {
        const target = Math.max(30, Math.min(60, this.reference));
        if (Math.abs(target - this.target) > 1) this.target = target;
      }
    }
    this.stable = rate;
  }

  sample(w: Timing, playing: boolean, conflict = false) {
    if (!this.auto) return;
    if (playing) this.elapsed += Math.min(1500, w.ms);
    while (this.writes.length && this.elapsed - this.writes[0] >= 60000) this.writes.shift();
    const oldBudget = this.budget;
    if (!this.trial) this.learn(w, conflict || w.work >= 0.8 * oldBudget);
    if (oldBudget !== this.budget) {
      this.clear();
      this.introCount = 0;
      return;
    }
    const b = this.budget;
    const bad = w.median > 1.18 * b || w.missed >= 0.25;
    const severe = w.median > 1.55 * b && w.severe >= 0.5;
    const good = w.median <= 1.05 * b && w.p95 <= 1.15 * b && w.missed < 0.05;
    const axis = this.classify(w);
    if (!playing) {
      if (this.entered) return;
      const hint = bad && this.reference >= 55 ? axis : undefined;
      this.introCount = hint ? (hint === this.intro && this.last && comparable(w, this.last) ? this.introCount + 1 : 1) : 0;
      this.last = w;
      this.intro = hint;
      return;
    }
    this.bad = bad ? this.bad + 1 : 0;
    this.severe = severe ? this.severe + 1 : 0;
    this.good = good ? this.good + 1 : 0;
    const previous = this.last;
    this.last = w;
    const t = this.trial;
    if (t && this.elapsed - t.start >= 10000) return this.rollback('timeout');
    if (!previous) return;
    const current = pair(previous, w);
    if (!comparable(previous, w)) return t ? this.rollback('workload changed') : this.clear();
    if (t) {
      if (!t.before) {
        t.before = current;
        return this.write(t.axis, t.was, 'entry comparison');
      }
      const matched = comparable(current, t.before);
      const passed = t.kind === 'entry' ? improves(t.before, current)
        : t.kind === 'up' ? this.good >= 2 : improves(current, t.before);
      if (!matched || !passed) {
        return this.rollback(matched ? 'no benefit' : 'workload changed');
      }
      this.settleProbe(current.fps);
      this.trial = undefined;
      this.failures = 0;
      return this.write(t.axis, t.level, 'confirmed');
    }
    if (this.elapsed < this.next || this.writes.length > 4 || this.elapsed < this.freeze) return;
    if (this.good >= 15 && this.elapsed >= this.upAfter) {
      const up = this.pixels > this.ceiling ? 'pixels' : this.step('decor', -1) !== this.decor ? 'decor' : undefined;
      if (!up) return;
      const level = this.step(up, -1);
      this.trial = { kind: 'up', level, axis: up, was: this[up], start: this.elapsed, before: current };
      return this.write(up, level, 'recover');
    }
    const ambiguous = this.reference > 0 && this.reference < 55 && this.target === 60;
    if (!axis || (this.bad < 3 && (this.severe < 2 || ambiguous))) return;
    if (ambiguous && this.probed) return;
    if (ambiguous) this.probed = true;
    const level = this.step(axis, 1);
    this.trial = { kind: 'down', level, axis, start: this.elapsed, was: this[axis], before: current };
    this.write(axis, level, 'pressure');
  }
}

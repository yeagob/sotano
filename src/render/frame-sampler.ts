export type Phase = 'loading' | 'dreamLoading' | 'dream' | 'morning' | 'title' | 'play' | 'special' | 'excluded';

export class FrameWindow {
  private readonly samples = new Float64Array(1024);
  private readonly sorted = new Float64Array(1024);
  count = 0;
  elapsed = 0;
  valid = 0;
  worst = 0;
  work = 0;
  submit = 0;
  visual = 0;
  objects = 0;
  draws = 0;
  triangles = 0;

  reset() {
    this.count = this.elapsed = this.valid = this.worst = 0;
    this.work = this.submit = this.visual = this.objects = this.draws = this.triangles = 0;
  }

  add(ms: number, work = 0, submit = 0, visual = 0, objects = 0, draws = 0, triangles = 0) {
    if (!Number.isFinite(ms) || ms <= 0 || this.count >= this.samples.length) {
      this.reset();
      return false;
    }
    this.samples[this.count++] = ms;
    this.elapsed += ms;
    this.valid += Math.min(ms, 250);
    this.worst = Math.max(this.worst, ms);
    this.work += work;
    this.submit += submit;
    this.visual += visual;
    this.objects += objects;
    this.draws += draws;
    this.triangles += triangles;
    return this.valid >= 1000 && this.count >= 6;
  }

  summarize(budget: number) {
    const n = this.count;
    if (!n) throw new Error('Empty timing window');
    this.sorted.set(this.samples);
    const values = this.sorted.subarray(0, n).sort();
    const percentile = (q: number) => values[Math.ceil(n * q) - 1]!;
    let misses = 0, severe = 0;
    for (let i = 0; i < n; i++) {
      if (values[i]! > 1.3 * budget) misses++;
      if (values[i]! > 1.5 * budget) severe++;
    }
    return {
      count: n, ms: this.elapsed, fps: 1000 * n / this.elapsed,
      median: percentile(0.5), p90: percentile(0.9), p95: percentile(0.95),
      worst: this.worst, missed: misses / n, severe: severe / n,
      work: this.work / n, submit: this.submit / n, visual: this.visual / n, objects: this.objects / n,
      draws: this.draws / n, triangles: this.triangles / n,
    };
  }
}

export type Timing = ReturnType<FrameWindow['summarize']>;

export function observeBoot(active: boolean) {
  const timing = new FrameWindow();
  let previous: number | undefined;
  let id: number | undefined;
  let start = 0;
  const stages: Record<string, number> = {};
  let stopped = !active;
  let fastest = 0, stable = 0;
  let frames = 0, elapsed = 0;
  function tick(now: number) {
    if (stopped || document.hidden) return;
    if (previous !== undefined && now > previous) {
      const delta = now - previous;
      frames++;
      elapsed += delta;
      if (timing.add(delta)) {
        const w = timing.summarize(1000 / 60);
        if (w.count >= 20 && w.p90 <= 1.12 * w.median) {
          if (Math.abs(stable - w.fps) <= 0.05 * w.fps) fastest = Math.max(fastest, w.fps);
          stable = w.fps;
        } else stable = 0;
        timing.reset();
      }
    }
    previous = now;
    id = requestAnimationFrame(tick);
  }
  function visibility() {
    if (id !== undefined) cancelAnimationFrame(id);
    previous = undefined;
    timing.reset();
    stable = 0;
    if (!stopped && !document.hidden) id = requestAnimationFrame(tick);
  }
  if (active) {
    start = performance.now();
    document.addEventListener('visibilitychange', visibility);
    visibility();
  }
  return {
    stages,
    get opportunityFPS() { return elapsed ? 1000 * frames / elapsed : null; },
    get fastest() { return fastest; },
    mark(stage: string) {
      if (active) stages[stage] = performance.now() - start;
    },
    stop() {
      if (stopped) return;
      stopped = true;
      document.removeEventListener('visibilitychange', visibility);
      visibility();
    },
  };
}

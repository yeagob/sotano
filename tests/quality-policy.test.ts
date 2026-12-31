import { expect, it, vi } from 'vitest';
import type { WebGLRenderer } from 'three';
import { FrameWindow } from '../src/render/frame-sampler';
import { QualityPolicy, ratioFor } from '../src/render/quality-policy';
import { QualityAdapter } from '../src/render/quality-adapter';

function windowAt(ms: number, work = 2, submit = 1, visual = 0, objects = 10, budget = 1000 / 60) {
  const w = new FrameWindow();
  while (!w.add(ms, work, submit, visual, objects)) continue;
  return w.summarize(budget);
}

function fresh() {
  const p = new QualityPolicy();
  p.viewport(1, 1080);
  p.sample(windowAt(1000 / 60), false, false);
  p.sample(windowAt(1000 / 60), false, false);
  p.enter();
  return p;
}

function play(p: QualityPolicy, n: number, ms: number) {
  for (let i = 0; i < n; i++) p.sample(windowAt(ms, 2, 1, 0, 10, p.budget), true, false);
}

it('clamps by short side and preserves low native ratios', () => {
  expect(ratioFor(1, 1080, 3)).toBe(0.75);
  expect(ratioFor(3, 800, 3)).toBe(1.5);
  expect(ratioFor(1, 400, 3)).toBe(0.9);
  expect(ratioFor(0.7, 320, 3)).toBe(0.7);
  expect(ratioFor(NaN, 0, 3)).toBe(1);
});

it('waits for consecutive moderate windows, confirms a gain and restores slowly', () => {
  const p = fresh();
  play(p, 2, 21);
  expect(p.changes).toBe(0);
  play(p, 1, 21);
  expect(p.pixels).toBe(1);
  play(p, 2, 17);
  expect(p.reason).toBe('confirmed');
  play(p, 14, 17);
  expect(p.pixels).toBe(1);
  play(p, 1, 17);
  expect(p.pixels).toBe(0);
  play(p, 2, 26);
  expect(p.pixels).toBe(1);
  play(p, 25, 17);
  expect(p.pixels).toBe(1);
});

it('rolls back failed severe trials and respects the lock', () => {
  const p = fresh();
  play(p, 2, 28);
  expect(p.pixels).toBe(1);
  play(p, 2, 28);
  expect(p.reason).toBe('no benefit');
  play(p, 20, 28);
  expect(p.changes).toBe(2);
  expect(p.pixels).toBe(0);
});

it('does not count partial evidence across a pause, photo, failed frame or viewport change', () => {
  const p = fresh();
  play(p, 1, 30);
  p.interrupt();
  play(p, 1, 30);
  expect(p.pixels).toBe(0);
  play(p, 1, 30);
  expect(p.pixels).toBe(1);
  p.viewport(1, 350);
  expect(p.pixels).toBe(0);
  play(p, 20, 40);
  expect(p.pixels).toBe(0);
});

it('protects gameplay work and distinguishes driver waits from visual CPU pressure', () => {
  const p = fresh();
  p.environment('wind');
  for (let i = 0; i < 4; i++) p.sample(windowAt(30, 26, 1, 2), true);
  expect(p.changes).toBe(0);
  p.interrupt();
  for (let i = 0; i < 2; i++) p.sample(windowAt(30, 21, 2, 15), true);
  expect([p.pixels, p.decor]).toEqual([0, 1]);
  p.interrupt();
  const gpu = fresh();
  for (let i = 0; i < 2; i++) gpu.sample(windowAt(30, 25, 20), true, false);
  expect([gpu.pixels, gpu.decor]).toEqual([1, 0]);
});

it('limits entry to one reversible step and compares against real play', () => {
  const p = new QualityPolicy();
  for (const ms of [16, 16, 29, 29]) p.sample(windowAt(ms), false, false);
  p.enter();
  expect(p.pixels).toBe(1);
  play(p, 2, 17);
  expect(p.pixels).toBe(0);
  play(p, 2, 25);
  expect([p.pixels, p.reason, p.changes]).toEqual([1, 'confirmed', 3]);
  p.configure(false, 3);
  play(p, 100, 16);
  expect(p.pixels).toBe(3);
});

it('accepts capped 30 and variable high refresh, with one probe on conflicting evidence', () => {
  const p = new QualityPolicy();
  play(p, 30, 1000 / 30);
  expect(p.changes).toBe(0);
  expect(p.target).toBeCloseTo(30);
  const q = new QualityPolicy();
  for (let i = 0; i < 40; i++) q.sample(windowAt(1000 / 30, 2, 1, 0, 10, q.budget), true, true);
  expect([q.pixels, q.changes]).toEqual([0, 2]);
  const high = fresh();
  for (const ms of [8, 12, 9, 7, 10]) play(high, 4, ms);
  expect(high.changes).toBe(0);
});

it('restores the last confirmed level when workload changes', () => {
  const p = fresh();
  play(p, 2, 30);
  for (let i = 0; i < 2; i++) p.sample(windowAt(15, 1, 1, 0, 40), true, false);
  expect(p.reason).toBe('workload changed');
  expect(p.pixels).toBe(0);
});

it('resizes once, reports manual edits even without a size change and tolerates context loss', () => {
  let lost = false;
  const gl = { drawingBufferWidth: 0, drawingBufferHeight: 0, isContextLost: () => lost };
  const set = vi.fn((w, h, r) => {
    gl.drawingBufferWidth = Math.floor(w * r);
    gl.drawingBufferHeight = Math.floor(h * r);
  });
  const report = vi.fn();
  const a = new QualityAdapter({ getContext: () => gl, setDrawingBufferSize: set } as unknown as WebGLRenderer, report, false);
  a.resize(1000, 600, 1);
  a.resize(1000, 600, 1);
  a.edit(false, 0);
  expect(set).toHaveBeenCalledTimes(1);
  expect(report).toHaveBeenLastCalledWith(false, 0, 100, 0);
  lost = true;
  a.edit(false, 3);
  expect(set).toHaveBeenCalledTimes(1);
  lost = false;
  a.restore();
  a.resize(1000, 600, 1);
  expect(gl.drawingBufferWidth).toBe(750);
});

it('uses only effective detail transitions on coarse displays, including recovery', () => {
  const p = fresh();
  p.environment('coarseWind');
  for (let i = 0; i < 2; i++) p.sample(windowAt(30, 16, 2, 10), true);
  expect(p.decor).toBe(3);
  play(p, 2, 17);
  expect(p.reason).toBe('confirmed');
  play(p, 15, 17);
  expect(p.decor).toBe(2);
  p.environment('coarse');
  expect([p.reason, p.decor]).toEqual(['workload changed', 3]);
  const q = fresh();
  q.environment('coarse');
  q.viewport(1, 360);
  play(q, 10, 28);
  expect(q.changes).toBe(0);
});

it('does not confirm a gain after turning away from a dense scene with the same actors', () => {
  const p = fresh();
  for (const ms of [30, 30, 15, 15]) {
    const w = new FrameWindow();
    while (!w.add(ms, 2, 1, 0, 10, ms * 10, ms * 100)) continue;
    p.sample(w.summarize(p.budget), true);
  }
  expect([p.reason, p.pixels]).toEqual(['workload changed', 0]);
});

it('checks an uncorroborated cold 40 FPS once, retaining only a real gain', () => {
  for (const after of [17, 25]) {
    const p = new QualityPolicy();
    play(p, 3, 25);
    expect(p.pixels).toBe(1);
    play(p, 2, after);
    expect(p.pixels).toBe(after === 17 ? 1 : 0);
    if (after === 25) {
      play(p, 70, 25);
      expect([p.target, p.pixels, p.changes]).toEqual([40, 0, 0]);
    }
  }
});

it('suspends quality writes after an inconsistent drawing buffer', () => {
  const gl = { drawingBufferWidth: 1000, drawingBufferHeight: 600, isContextLost: () => false };
  const set = vi.fn();
  const a = new QualityAdapter({ getContext: () => gl, setDrawingBufferSize: set } as unknown as WebGLRenderer, vi.fn(), false);
  a.resize(1000, 600, 1);
  a.edit(false, 3);
  expect(set).toHaveBeenLastCalledWith(1000, 600, 1);
  expect([a.failed, a.percent, a.decor]).toEqual([true, 100, 0]);
  a.edit(true, 0);
  expect(set).toHaveBeenCalledTimes(3);
});

it('isolates automatic pixel and exterior trials without blocking manual presets', () => {
  for (const [pixels, decor] of [[true, false], [false, true], [false, false]]) {
    const p = new QualityPolicy(pixels, decor);
    p.environment('wind');
    play(p, 2, 16);
    play(p, 2, 28);
    expect([p.pixels, p.decor]).toEqual([Number(pixels), Number(decor)]);
    p.configure(false, 3);
    expect([p.pixels, p.decor]).toEqual([3, 3]);
  }
});

it('never exceeds the rolling write allowance while stepping down and recovering', () => {
  const p = fresh();
  play(p, 3, 25.5);
  play(p, 5, 23);
  play(p, 5, 20);
  play(p, 2, 16);
  expect([p.pixels, p.changes]).toEqual([3, 3]);
  play(p, 15, 16);
  play(p, 2, 25);
  expect([p.pixels, p.changes]).toEqual([3, 5]);
  for (let i = 0; i < 120; i++) {
    play(p, 1, 16);
    expect(p.changes).toBeLessThanOrEqual(6);
  }
  expect(p.pixels).toBe(0);
});

it('can react to severe pressure after confirming a cold 40 to 45 FPS gain', () => {
  const p = new QualityPolicy();
  play(p, 3, 25);
  play(p, 2, 1000 / 45);
  expect(p.target).toBeCloseTo(45);
  expect([p.reason, p.pixels]).toEqual(['confirmed', 1]);
  play(p, 4, 1000 / 45);
  play(p, 2, 50);
  expect([p.reason, p.pixels]).toEqual(['pressure', 2]);
});

it('records busy dream frames without learning their rate or proposing an entry cut', () => {
  const gl = { drawingBufferWidth: 1000, drawingBufferHeight: 600, isContextLost: () => false };
  const a = new QualityAdapter({ getContext: () => gl, setDrawingBufferSize: vi.fn() } as unknown as WebGLRenderer, vi.fn(), false);
  a.resize(1000, 600, 1);
  for (let i = 0; i < 200; i++) {
    a.begin();
    a.prepare('dreamLoading', -3);
    a.rendered = true;
    a.end(i < 100 ? 16 : 40, 4, 3);
  }
  expect(a.windows.dreamLoading?.fps).toBe(25);
  expect(a.windows.dream).toBeUndefined();
  a.begin();
  a.prepare('play', 0);
  expect([a.policy.changes, a.policy.target]).toEqual([0, 60]);
});

it('offers a reversible indoor decor trial only when the shared pool can actually draw less', () => {
  const crowded = new QualityPolicy(false, true), sparse = new QualityPolicy(false, true);
  for (const p of [crowded, sparse]) {
    p.viewport(1, 1080);
    p.sample(windowAt(1000 / 60), false, false);
    p.sample(windowAt(1000 / 60), false, false);
    p.enter();
  }
  crowded.cosmeticPressure(360, 28, 1020);
  sparse.cosmeticPressure(16, 28, 1020);
  for (const p of [crowded, sparse]) for (let i = 0; i < 3; i++) p.sample(windowAt(28, 8, 2, 5), true);
  expect([crowded.ceiling, crowded.pixels, crowded.decor]).toEqual([0, 0, 1]);
  expect(sparse.decor).toBe(0);
  expect(crowded.testing).toBe(true);
  for (let i = 0; i < 4; i++) crowded.sample(windowAt(28, 8, 2, 5), true);
  expect(crowded.decor).toBe(0);
  expect(crowded.reason).toBe('no benefit');
});

const adorned = { triangles: [60000, 40000, 20000, 0], draws: [0, 0, 0, 0] };

it('reduces heavy adornments before resolution and gives them back when play is smooth', () => {
  const p = fresh();
  p.adornmentPressure(adorned, 100000);
  play(p, 2, 30);
  expect([p.pixels, p.decor]).toEqual([0, 1]);
  play(p, 2, 17);
  expect(p.reason).toBe('confirmed');
  play(p, 15, 17);
  expect([p.pixels, p.decor]).toEqual([0, 0]);
});

it('never touches adornments while play is healthy and skips the ones that weigh nothing', () => {
  const healthy = fresh();
  healthy.adornmentPressure(adorned, 100000);
  play(healthy, 60, 1000 / 60);
  expect([healthy.pixels, healthy.decor, healthy.changes]).toEqual([0, 0, 0]);
  const light = fresh();
  light.adornmentPressure({ triangles: [900, 600, 300, 0], draws: [1, 1, 1, 0] }, 100000);
  play(light, 2, 30);
  expect([light.pixels, light.decor]).toEqual([1, 0]);
});

it('compares the scene without its adornments, so removing them still counts as the same view', () => {
  const gl = { drawingBufferWidth: 1000, drawingBufferHeight: 600, isContextLost: () => false };
  const a = new QualityAdapter({ getContext: () => gl, setDrawingBufferSize: vi.fn() } as unknown as WebGLRenderer, vi.fn(), false);
  a.resize(1000, 600, 1);
  const frames = (n: number, ms: (decor: number) => number) => {
    for (let i = 0; i < n; i++) {
      a.begin();
      a.prepare('play', 0);
      a.rendered = true;
      a.draws = 50;
      a.triangles = 100000 + adorned.triangles[a.decor]!;
      a.observeAdornments(adorned, 0, adorned.triangles[a.decor]!);
      a.end(ms(a.decor), 4, 3);
    }
  };
  frames(400, () => 1000 / 60);
  expect([a.decor, a.percent]).toEqual([0, 100]);
  frames(260, decor => decor ? 17 : 30);
  expect([a.decor, a.percent, a.policy.reason]).toEqual([1, 100, 'confirmed']);
});

it('keeps the touch particle allowance as the lightest starting point', () => {
  const p = fresh();
  p.cosmeticFloor = 1;
  p.cosmeticPressure(200, 0, 1020);
  play(p, 2, 28);
  expect([p.pixels, p.decor]).toEqual([1, 0]);
});

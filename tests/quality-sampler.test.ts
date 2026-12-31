import { describe, expect, it, vi, afterEach } from 'vitest';
import { FrameWindow, observeBoot } from '../src/render/frame-sampler';

describe('Raw presentation intervals', () => {
  afterEach(() => vi.unstubAllGlobals());
  it.each([30, 40, 50, 59.94, 60, 90, 120, 144])('preserves %d Hz', rate => {
    const w = new FrameWindow();
    for (let i = 0; i < 150; i++) w.add(1000 / rate);
    expect(w.summarize(1000 / rate).fps).toBeCloseTo(rate, 6);
  });
  it('reports a stall once without letting it close an entire window', () => {
    const w = new FrameWindow();
    expect(w.add(2500)).toBe(false);
    for (let i = 0; i < 50; i++) w.add(16);
    expect(w.summarize(17)).toMatchObject({ median: 16, p95: 16, worst: 2500, missed: 1 / 51 });
    for (const invalid of [0, -1, NaN, Infinity]) {
      w.add(16);
      expect(w.add(invalid)).toBe(false);
      expect(w.count).toBe(0);
    }
  });
  it('does not start a production observer and tears down once on handoff', () => {
    const doc = Object.assign(new EventTarget(), { hidden: false });
    const raf = vi.fn(() => 1), cancel = vi.fn();
    vi.stubGlobal('document', doc);
    vi.stubGlobal('requestAnimationFrame', raf);
    vi.stubGlobal('cancelAnimationFrame', cancel);
    observeBoot(false).stop();
    expect(raf).not.toHaveBeenCalled();
    const boot = observeBoot(true);
    expect(boot.opportunityFPS).toBeNull();
    doc.hidden = true;
    doc.dispatchEvent(new Event('visibilitychange'));
    doc.hidden = false;
    doc.dispatchEvent(new Event('visibilitychange'));
    boot.stop();
    boot.stop();
    doc.dispatchEvent(new Event('visibilitychange'));
    expect(raf).toHaveBeenCalledTimes(2);
    expect(cancel).toHaveBeenLastCalledWith(1);
  });
});

it('gates each parity path separately and keeps special entry points opt-out', async () => {
  try {
    for (const [search, qa, batches, uploads] of [
      ['', true, false, false],
      ['?quality=off', false, false, false],
      ['?quality=qa', true, false, false],
      ['?sandbox', false, false, false],
      ['?sky', false, false, false],
      ['?test&quality=qa', true, true, true],
      ['?test&quality=qa&batches=off', true, false, true],
      ['?test&quality=qa&uploads=off', true, true, false],
      ['?test&quality=qa&parity=off', true, false, false],
      ['?test&quality=qa&sandbox', false, false, false],
      ['?test=ego&quality=qa', false, false, false],
    ]) {
      vi.stubGlobal('location', { search });
      vi.resetModules();
      const flags = await import('../src/render/quality-flags');
      expect([flags.qualityOn, flags.qualityBatches, flags.qualityUploads]).toEqual([qa, batches, uploads]);
    }
  } finally {
    vi.unstubAllGlobals();
    vi.resetModules();
  }
});

it('keeps automated captures at full detail unless they ask for the controller', async () => {
  try {
    for (const [search, on] of [['', false], ['?quality=on', true], ['?test&quality=qa', true]] as const) {
      vi.stubGlobal('location', { search });
      vi.stubGlobal('navigator', { webdriver: true });
      vi.resetModules();
      expect((await import('../src/render/quality-flags')).qualityOn).toBe(on);
    }
  } finally {
    vi.unstubAllGlobals();
    vi.resetModules();
  }
});
